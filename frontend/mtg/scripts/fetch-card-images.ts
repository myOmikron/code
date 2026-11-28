//! Downloads the reference images the scanner index is built from and writes the catalogue.
//!
//! Pulls Scryfall's `default_cards` and `all_cards` bulk files, derives the catalogue from them
//! (`scripts/scan-catalogue.ts`: every paper face of `default_cards`, then the scanned printings
//! of each index language), fetches every image that is missing or that Scryfall has replaced
//! since it was fetched, and writes faces.jsonl with exactly the faces whose image is on disk.
//!
//! The catalogue's order carries no meaning: vectors are looked up by face identity, so a new set
//! may land anywhere in it. faces.jsonl is replaced atomically, and each face records the version
//! of the image on disk (`imageVersion`), which is how a replaced image is noticed on the next run.
//! A face listed before versions were recorded adopts the current one without a download.
//!
//! Resumable: an interrupted run is continued by starting it again.
//!
//! Usage: node scripts/fetch-card-images.mjs [--size normal] [--rate 12] [--concurrency 6]
//!            [--langs ko,zht,...|none] [--cache DIR] [--faces F] [--offline]
import { createReadStream, createWriteStream } from "node:fs";
import { mkdir, open, readFile, rename, stat, writeFile } from "node:fs/promises";
import { createInterface } from "node:readline";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { dirname, join } from "node:path";
import { createGunzip } from "node:zlib";
import { INDEX_LANGUAGES, defaultFaces, languageFace } from "./scan-catalogue";
import type { CatalogueFace, ScryfallCard } from "./scan-catalogue";
import { cacheDir as chosenCache, facesPath, option } from "./scan-paths";
import { faceKey } from "./vector-store";

const USER_AGENT = "PlanariumIndexBuilder/0.2";
const MIN_IMAGE_BYTES = 2048;

const cacheDir = chosenCache();
const statePath = join(cacheDir, "fetch-state.json");
const outputPath = facesPath();
const imageSize = option("--size", "normal");
const requestsPerSecond = Number(option("--rate", "12"));
const concurrency = Number(option("--concurrency", "6"));
const offline = process.argv.includes("--offline");
const languagesOption = option("--langs", INDEX_LANGUAGES.join(","));
const languages = languagesOption === "none" ? [] : languagesOption.split(",").filter(Boolean);

/** The bulk files the catalogue comes from, by Scryfall's type name. */
const BULK_FILES = { default_cards: "default-cards.jsonl.gz", all_cards: "all-cards.jsonl.gz" } as const;
type BulkType = keyof typeof BULK_FILES;

/**
 * Token bucket shared by all workers, so the whole run stays under the rate Scryfall asks for
 *
 * @param perSecond requests per second
 * @returns a function that resolves when the next request may go
 */
function createRateLimiter(perSecond: number): () => Promise<void> {
    const interval = 1000 / perSecond;
    let next = 0;
    return async () => {
        const now = Date.now();
        const at = Math.max(now, next);
        next = at + interval;
        if (at > now) await new Promise((resolve) => setTimeout(resolve, at - now));
    };
}

const throttle = createRateLimiter(requestsPerSecond);

/**
 * Reads a JSON file, or a fallback when it is absent or broken
 *
 * @param path the file
 * @param fallback what to return otherwise
 * @returns the parsed content
 */
async function readJson<T>(path: string, fallback: T): Promise<T> {
    try {
        return JSON.parse(await readFile(path, "utf8"));
    } catch {
        return fallback;
    }
}

/**
 * Downloads a bulk file unless the one on disk is current
 *
 * @param type Scryfall's name for it
 * @returns the path on disk
 */
async function ensureBulk(type: BulkType): Promise<string> {
    const path = join(cacheDir, BULK_FILES[type]);
    if (offline) return path;
    const response = await fetch("https://api.scryfall.com/bulk-data", {
        headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
    });
    if (!response.ok) throw new Error(`bulk-data: HTTP ${response.status}`);
    const { data } = (await response.json()) as {
        data: { type: string; jsonl_download_uri?: string; updated_at: string }[];
    };
    const entry = data.find((item) => item.type === type);
    if (!entry?.jsonl_download_uri) throw new Error(`${type} fehlt in der bulk-data Liste`);

    const state = await readJson<Record<string, unknown>>(statePath, {});
    const key = type === "default_cards" ? "bulkUpdatedAt" : `${type}UpdatedAt`;
    if ((await stat(path).catch(() => null)) && state[key] === entry.updated_at) return path;

    process.stderr.write(`Lade ${type} (${entry.updated_at})\n`);
    const download = await fetch(entry.jsonl_download_uri, { headers: { "User-Agent": USER_AGENT } });
    if (!download.ok || !download.body) throw new Error(`${type}: HTTP ${download.status}`);
    const temporary = `${path}.tmp`;
    await pipeline(Readable.fromWeb(download.body as never), createWriteStream(temporary));
    await rename(temporary, path);
    await writeFile(statePath, JSON.stringify({ ...state, [key]: entry.updated_at }, null, 2));
    return path;
}

/**
 * Yields every card object of a bulk file without holding it all in memory
 *
 * @param path the gzipped JSON lines file
 * @yields each card
 */
async function* readBulk(path: string): AsyncGenerator<ScryfallCard> {
    const lines = createInterface({ input: createReadStream(path).pipe(createGunzip()), crlfDelay: Infinity });
    for await (const line of lines) {
        if (line) yield JSON.parse(line);
    }
}

/**
 * The catalogue the bulk files describe, before any download
 *
 * @returns the faces, `default_cards` first, then each language in turn
 */
async function buildCatalogue(): Promise<CatalogueFace[]> {
    const faces: CatalogueFace[] = [];
    const ids = new Set<string>();
    for await (const card of readBulk(await ensureBulk("default_cards"))) {
        for (const face of defaultFaces(card, imageSize)) {
            faces.push(face);
            ids.add(face.id);
        }
    }
    process.stderr.write(`default_cards: ${faces.length} Faces\n`);
    if (languages.length === 0) return faces;

    const byLanguage = new Map<string, CatalogueFace[]>(languages.map((language) => [language, []]));
    for await (const card of readBulk(await ensureBulk("all_cards"))) {
        const bucket = byLanguage.get(card.lang);
        if (!bucket || ids.has(card.id)) continue;
        const face = languageFace(card);
        if (face) bucket.push(face);
    }
    for (const [language, bucket] of byLanguage) {
        process.stderr.write(`${language}: ${bucket.length} Faces\n`);
        faces.push(...bucket);
    }
    return faces;
}

/**
 * Whether a cached image is complete, not merely present: every jpeg ends in ffd9, and a
 * transfer cut short does not
 *
 * @param path the cached file
 * @returns whether it can be used
 */
async function complete(path: string): Promise<boolean> {
    const handle = await open(path, "r").catch(() => null);
    if (!handle) return false;
    try {
        const size = (await handle.stat()).size;
        if (size < MIN_IMAGE_BYTES) return false;
        const tail = Buffer.alloc(2);
        await handle.read(tail, 0, 2, size - 2);
        return tail[0] === 0xff && tail[1] === 0xd9;
    } finally {
        await handle.close();
    }
}

/**
 * Downloads one image, replacing the cached file only once the new one is complete
 *
 * @param face what to fetch
 * @param path where it goes
 * @returns whether the image is now on disk, false for a 404
 */
async function download(face: CatalogueFace, path: string): Promise<boolean> {
    for (let attempt = 0; attempt < 5; attempt += 1) {
        await throttle();
        let response: Response;
        try {
            response = await fetch(face.url, { headers: { "User-Agent": USER_AGENT } });
        } catch (error) {
            if (attempt === 4) throw error;
            await new Promise((resolve) => setTimeout(resolve, 2000 * 2 ** attempt));
            continue;
        }
        if (response.status === 429 || response.status >= 500) {
            const retryAfter = Number(response.headers.get("retry-after")) * 1000;
            await new Promise((resolve) => setTimeout(resolve, retryAfter || 2000 * 2 ** attempt));
            continue;
        }
        if (response.status === 404) return false;
        if (!response.ok) throw new Error(`${face.id}: HTTP ${response.status}`);

        const body = Buffer.from(await response.arrayBuffer());
        if (body.byteLength < MIN_IMAGE_BYTES || body[body.length - 2] !== 0xff || body[body.length - 1] !== 0xd9) {
            if (attempt === 4) throw new Error(`${face.id}: Bild unvollständig`);
            continue;
        }
        await mkdir(dirname(path), { recursive: true });
        const temporary = `${path}.tmp`;
        await writeFile(temporary, body);
        await rename(temporary, path);
        return true;
    }
    throw new Error(`${face.id}: nach 5 Versuchen aufgegeben`);
}

/**
 * The image version each face of the previous catalogue had on disk
 *
 * @returns versions by face key
 */
async function previousVersions(): Promise<Map<string, string | undefined>> {
    const versions = new Map<string, string | undefined>();
    if (!(await stat(outputPath).catch(() => null))) return versions;
    const lines = createInterface({ input: createReadStream(outputPath), crlfDelay: Infinity });
    for await (const line of lines) {
        if (!line) continue;
        const face = JSON.parse(line);
        versions.set(faceKey(face.id, face.face), face.imageVersion);
    }
    return versions;
}

async function main(): Promise<void> {
    await mkdir(join(cacheDir, "images"), { recursive: true });
    const catalogue = await buildCatalogue();
    const before = await previousVersions();
    process.stderr.write(`${catalogue.length} Faces im Katalog, ${before.size} im bisherigen\n`);

    const counts = { present: 0, fetched: 0, replaced: 0, missing: 0, failed: 0 };
    const keep = new Array<boolean>(catalogue.length).fill(false);
    const versions = new Array<string | undefined>(catalogue.length);
    const started = Date.now();
    let cursor = 0;
    let done = 0;

    const progress = () => {
        const rate = (counts.fetched + counts.replaced) / Math.max((Date.now() - started) / 1000, 1);
        process.stderr.write(
            `\r${done}/${catalogue.length}  vorhanden ${counts.present}  neu ${counts.fetched}  ersetzt ${counts.replaced}  ` +
                `ohne Bild ${counts.missing}  fehler ${counts.failed}  ${rate.toFixed(1)}/s   `,
        );
    };

    const worker = async () => {
        while (cursor < catalogue.length) {
            const index = cursor;
            cursor += 1;
            const face = catalogue[index];
            const path = join(cacheDir, face.image);
            const key = faceKey(face.id, face.face);
            const known = before.has(key) ? before.get(key) : undefined;
            const present = await complete(path);
            const current = present && (known === undefined || known === face.imageVersion);
            try {
                if (current) {
                    counts.present += 1;
                    keep[index] = true;
                    versions[index] = face.imageVersion;
                } else if (!offline && (await download(face, path))) {
                    counts[present ? "replaced" : "fetched"] += 1;
                    keep[index] = true;
                    versions[index] = face.imageVersion;
                } else if (present) {
                    keep[index] = true;
                    versions[index] = known;
                } else {
                    counts.missing += 1;
                }
            } catch (error) {
                counts.failed += 1;
                keep[index] = present;
                versions[index] = known;
                process.stderr.write(`\n${(error as Error).message}\n`);
            }
            done += 1;
            if (done % 2000 === 0) progress();
        }
    };
    await Promise.all(Array.from({ length: concurrency }, worker));
    progress();
    process.stderr.write("\n");

    const temporary = `${outputPath}.tmp`;
    const sink = createWriteStream(temporary);
    let written = 0;
    for (const [index, face] of catalogue.entries()) {
        if (!keep[index]) continue;
        const { url: _url, imageVersion: _version, ...row } = face;
        const line = `${JSON.stringify(versions[index] === undefined ? row : { ...row, imageVersion: versions[index] })}\n`;
        if (!sink.write(line)) {
            await new Promise<void>((resolve) => sink.once("drain", () => resolve()));
        }
        written += 1;
    }
    await new Promise<void>((resolve, reject) =>
        sink.end((error?: Error | null) => (error ? reject(error) : resolve())),
    );
    await rename(temporary, outputPath);

    if (!offline) {
        const state = await readJson<Record<string, unknown>>(statePath, {});
        await writeFile(
            statePath,
            JSON.stringify(
                { ...state, imageSize, languages, total: written, ...counts, finishedAt: new Date().toISOString() },
                null,
                2,
            ),
        );
    }
    process.stderr.write(`${written} Faces nach ${outputPath}\n`);
}

await main();
