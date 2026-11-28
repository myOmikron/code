//! Embeds the reference images that have no vector yet and keeps them in a keyed vector store.
//!
//! This is the expensive half of the index build, so it produces raw float32 vectors and nothing
//! else; `scan:pack` projects, quantises and packs them in seconds. Vectors are kept per face
//! identity (Scryfall id, face index, digest of the image) in `scripts/vector-store.ts`, never by
//! row, so a catalogue that grows or reorders between runs costs exactly the faces that are new or
//! whose image changed. A store is bound to one model file, preprocessing and pooling, and refuses
//! to be opened as anything else.
//!
//! Preprocessing and pooling come from `src/scanner/embedding.ts`, the same module the app uses,
//! because a reference vector and a query vector must be produced by identical arithmetic.
//!
//! Resumable: every batch is written as it is done, and a rerun embeds only what is still missing.
//! `--shard k/n` embeds the faces whose id falls into shard k, so n processes share the work
//! without coordinating; `--parallel n` starts them. `--prune` rewrites the store with exactly the
//! catalogue's vectors. `--import-rows F` converts a raw row-ordered vector file of the old
//! builder, aligned to the current catalogue, after checking a sample against fresh embeddings.
//!
//! Usage: node scripts/build-embedding-index.mjs [--model dinov2-small|dhv-embed] [--model-file F]
//!            [--preprocessing P] [--store DIR] [--faces F] [--cache DIR] [--embeddings DIR]
//!            [--batch 16] [--threads 12] [--limit N] [--shard k/n | --parallel n] [--prune]
//!            [--verify-images] [--dry-run] [--import-rows F.f32 [--check 48]]
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";
import { open, readFile, stat } from "node:fs/promises";
import { createInterface } from "node:readline";
import { basename, extname, join } from "node:path";
import sharp from "sharp";
import { prepareForModel } from "../src/scanner/embedding";
import type { Preprocessing } from "../src/scanner/embedding";
import type { RgbaImage } from "../src/scanner/card-detect";
import {
    cacheDir as chosenCache,
    chosenModel,
    createNodeEmbedder,
    embeddingsDir,
    facesPath,
    modelFile,
    option,
} from "./node-scanner";
import type { NodeEmbedder } from "./node-scanner";
import {
    compactStore,
    createSegment,
    encodeRecord,
    faceKey,
    loadImage,
    mapLimit,
    openStore,
    planStore,
    readImageState,
    shardOf,
} from "./vector-store";
import type { FaceRef, ImageState, Plan, StoreIdentity, VectorStore } from "./vector-store";

/** How many batches are decoded ahead of inference. */
const DECODE_AHEAD = 3;

const cacheDir = chosenCache();
const batchSize = Number(option("--batch", "16"));
const threads = Number(option("--threads", "12"));
const limit = Number(option("--limit", "0"));
const shard = option("--shard", "");
const parallel = Number(option("--parallel", "0"));
const prune = process.argv.includes("--prune");
const verifyImages = process.argv.includes("--verify-images");
const dryRun = process.argv.includes("--dry-run");
const importRows = option("--import-rows", "");

const spec = chosenModel();
const modelPath = modelFile(spec);
const variant = option("--preprocessing", spec.preprocessing) as Preprocessing;
const dim = spec.dim;
const storeDir = option(
    "--store",
    join(embeddingsDir(), `${spec.id}.${variant}.${basename(modelPath, extname(modelPath))}`),
);
const [shardIndex, shardCount] = shard ? shard.split("/").map(Number) : [0, 1];
if (shard) sharp.concurrency(Number(option("--decode-threads", "2")));

/**
 * The identity the store is opened as
 *
 * @returns the identity, with the model file's hash
 */
async function storeIdentity(): Promise<StoreIdentity> {
    return {
        formatVersion: 1,
        model: spec.id,
        modelFile: basename(modelPath),
        modelSha256: createHash("sha256")
            .update(await readFile(modelPath))
            .digest("hex"),
        preprocessing: variant,
        pooling: spec.pooling,
        dim,
        index: spec.index,
    };
}

/**
 * The catalogue as the store sees it
 *
 * @returns every face with its absolute image path, in catalogue order
 * @throws when a face appears twice
 */
async function readFaces(): Promise<(FaceRef & { lang: string })[]> {
    const lines = createInterface({ input: createReadStream(facesPath()), crlfDelay: Infinity });
    const faces: (FaceRef & { lang: string })[] = [];
    const seen = new Set<string>();
    for await (const line of lines) {
        if (!line) continue;
        const face = JSON.parse(line);
        const key = faceKey(face.id, face.face);
        if (seen.has(key)) throw new Error(`${facesPath()}: ${key} doppelt`);
        seen.add(key);
        faces.push({ id: face.id, face: face.face, image: join(cacheDir, face.image), lang: face.lang ?? "?" });
    }
    return faces;
}

/**
 * Decodes one reference image to full-resolution RGBA and hands it to the shared preprocessing
 *
 * @param content the image file
 * @returns model input, or null if it cannot be decoded
 */
async function decode(content: Buffer): Promise<Float32Array | null> {
    try {
        const { data, info } = await sharp(content).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
        const image: RgbaImage = { data: new Uint8ClampedArray(data), width: info.width, height: info.height };
        return await prepareForModel(image, variant);
    } catch {
        return null;
    }
}

/**
 * Prints what the store holds for the catalogue
 *
 * @param plan from {@link planStore}
 * @param store the store
 * @param total faces in the catalogue
 */
function report(plan: Plan, store: VectorStore, total: number): void {
    const kept = plan.valid.size;
    process.stderr.write(
        `${store.dir}\n` +
            `  Katalog ${total}: vorhanden ${kept}${plan.refresh.length ? ` (davon ${plan.refresh.length} nur neu gestempelt)` : ""}, ` +
            `neu ${plan.fresh.length}, Bild geändert ${plan.changed.length}, ohne Bild ${plan.noImage.length}\n` +
            `  verwaist ${plan.orphans}` +
            `${store.damaged ? `, beschädigte Einträge ${store.damaged}` : ""}` +
            `${store.torn ? `, abgebrochene Segmente ${store.torn}` : ""}\n`,
    );
    if (plan.noImage.length > 0) {
        process.stderr.write(
            `  ohne Bild: ${plan.noImage
                .slice(0, 5)
                .map((face) => face.image)
                .join(", ")}\n`,
        );
    }
}

/**
 * Embeds faces and appends their records, batch by batch
 *
 * @param store the store
 * @param todo the faces to embed
 * @param embedder the model session
 * @returns faces whose image could not be read or decoded
 */
async function embedAll(store: VectorStore, todo: FaceRef[], embedder: NodeEmbedder): Promise<FaceRef[]> {
    const writer = await createSegment(store, shard ? `s${shardIndex}of${shardCount}` : "");
    const failed: FaceRef[] = [];
    const started = Date.now();
    let processed = 0;

    const batches: FaceRef[][] = [];
    for (let start = 0; start < todo.length; start += batchSize) batches.push(todo.slice(start, start + batchSize));
    const load = (batch: FaceRef[]) =>
        Promise.all(
            batch.map(async (face) => {
                const loaded = await loadImage(face.image);
                return loaded ? { state: loaded.state, input: await decode(loaded.content) } : null;
            }),
        );
    const pending = new Map<number, ReturnType<typeof load>>();
    for (let index = 0; index < Math.min(DECODE_AHEAD, batches.length); index += 1)
        pending.set(index, load(batches[index]));

    try {
        for (const [index, batch] of batches.entries()) {
            const decoded = await pending.get(index)!;
            pending.delete(index);
            if (index + DECODE_AHEAD < batches.length)
                pending.set(index + DECODE_AHEAD, load(batches[index + DECODE_AHEAD]));

            const usable = batch
                .map((face, item) => ({ face, loaded: decoded[item] }))
                .filter((entry): entry is { face: FaceRef; loaded: { state: ImageState; input: Float32Array } } => {
                    if (entry.loaded?.input) return true;
                    failed.push(entry.face);
                    return false;
                });
            if (usable.length > 0) {
                const vectors = await embedder.embedPrepared(usable.map((entry) => entry.loaded.input));
                await writer.append(
                    usable.map((entry, item) =>
                        encodeRecord(entry.face.id, entry.face.face, entry.loaded.state, vectors[item]),
                    ),
                );
            }

            processed += batch.length;
            if (index % 20 === 0 || index === batches.length - 1) {
                const rate = processed / Math.max((Date.now() - started) / 1000, 1);
                const left = Math.round((todo.length - processed) / Math.max(rate, 0.001));
                const line =
                    `${shard ? `[${shard}] ` : ""}${processed}/${todo.length}  ${rate.toFixed(1)}/s  ` +
                    `noch ~${Math.floor(left / 60)} min  fehler ${failed.length}`;
                process.stderr.write(shard ? `${line}\n` : `\r${line}   `);
            }
        }
    } finally {
        await writer.close();
    }
    if (!shard) process.stderr.write("\n");
    process.stderr.write(
        `${writer.written} Vektoren nach ${writer.path} in ${((Date.now() - started) / 1000).toFixed(1)} s\n`,
    );
    return failed;
}

/**
 * Rows a migration checks against fresh embeddings: both ends, four spread over each language's
 * rows and an even spread over the whole file
 *
 * @param faces the catalogue
 * @param spread how many evenly spaced rows to add
 * @returns row numbers, ascending
 */
function checkRows(faces: { lang: string }[], spread: number): number[] {
    const byLanguage = new Map<string, number[]>();
    faces.forEach((face, row) => {
        const rows = byLanguage.get(face.lang);
        if (rows) rows.push(row);
        else byLanguage.set(face.lang, [row]);
    });
    const picked = new Set<number>([0, faces.length - 1]);
    for (const rows of byLanguage.values()) {
        for (const share of [0, 1 / 3, 2 / 3, 1])
            picked.add(rows[Math.min(rows.length - 1, Math.floor(share * rows.length))]);
    }
    for (let step = 0; step < spread; step += 1) picked.add(Math.floor(((step + 0.5) * faces.length) / spread));
    return [...picked].sort((a, b) => a - b);
}

/**
 * Converts a raw vector file of the old row-ordered builder into a store segment.
 *
 * The file must hold one vector per catalogue row, in catalogue order. That is checked rather than
 * believed: a sample of rows is embedded again and must agree with the file, which a file aligned
 * to another catalogue cannot. Images modified after the file was written are left out, since
 * their vector cannot be of the image on disk; they are embedded on the next run.
 *
 * @param store an empty store
 * @param faces the catalogue the file is aligned to
 */
async function importRawRows(store: VectorStore, faces: (FaceRef & { lang: string })[]): Promise<void> {
    if (store.segments.length > 0)
        throw new Error(`${store.dir} ist nicht leer, Übernahme nur in einen neuen Speicher`);
    const sidecar = await readFile(importRows.replace(/\.f32$/, ".json"), "utf8")
        .then((text) => JSON.parse(text))
        .catch(() => null);
    if (sidecar) {
        const expected: Record<string, unknown> = { model: spec.id, dim, preprocessing: variant, count: faces.length };
        if (sidecar.modelFile) expected.modelFile = basename(modelPath);
        const wrong = Object.entries(expected).filter(([key, value]) => sidecar[key] !== value);
        if (wrong.length > 0) {
            throw new Error(
                `${importRows} passt nicht: ${wrong.map(([key, value]) => `${key} ${JSON.stringify(sidecar[key])} statt ${JSON.stringify(value)}`).join(", ")}`,
            );
        }
    }
    const info = await stat(importRows, { bigint: true });
    if (info.size !== BigInt(faces.length * dim * 4)) {
        throw new Error(
            `${importRows} hat ${Number(info.size) / (dim * 4)} Vektoren, der Katalog ${faces.length} Zeilen`,
        );
    }
    const raw = await open(importRows, "r");
    const rowVector = async (row: number): Promise<Float32Array> => {
        const buffer = Buffer.alloc(dim * 4);
        await raw.read(buffer, 0, dim * 4, row * dim * 4);
        return new Float32Array(buffer.buffer, buffer.byteOffset, dim);
    };

    const rows = checkRows(faces, Number(option("--check", "48")));
    const embedder = await createNodeEmbedder(spec, modelPath, threads, variant);
    let worst = 1;
    const misfits: string[] = [];
    for (const row of rows) {
        const loaded = await loadImage(faces[row].image);
        const input = loaded ? await decode(loaded.content) : null;
        if (!input) throw new Error(`Zeile ${row}: ${faces[row].image} nicht lesbar`);
        const [fresh] = await embedder.embedPrepared([input]);
        const stored = await rowVector(row);
        let dot = 0;
        let a = 0;
        let b = 0;
        for (let k = 0; k < dim; k += 1) {
            dot += fresh[k] * stored[k];
            a += fresh[k] * fresh[k];
            b += stored[k] * stored[k];
        }
        const cosine = dot / Math.sqrt(a * b);
        worst = Math.min(worst, cosine);
        if (!(cosine >= 0.999)) misfits.push(`Zeile ${row} (${faces[row].id}) cos ${cosine.toFixed(4)}`);
    }
    process.stderr.write(`Stichprobe: ${rows.length} Zeilen neu eingebettet, kleinster Kosinus ${worst.toFixed(6)}\n`);
    if (misfits.length > 0) {
        await raw.close();
        throw new Error(`${importRows} passt nicht zum Katalog:\n  ${misfits.slice(0, 10).join("\n  ")}`);
    }

    process.stderr.write(`Bilder hashen: ${faces.length}\n`);
    const started = Date.now();
    const states = await mapLimit(faces, 32, (face) => readImageState(face.image, true));
    process.stderr.write(`gehasht in ${((Date.now() - started) / 1000).toFixed(1)} s\n`);

    const writer = await createSegment(store, "import");
    let newer = 0;
    let absent = 0;
    const chunkRows = 4096;
    const buffer = Buffer.alloc(chunkRows * dim * 4);
    for (let first = 0; first < faces.length; first += chunkRows) {
        const take = Math.min(chunkRows, faces.length - first);
        await raw.read(buffer, 0, take * dim * 4, first * dim * 4);
        const records: Buffer[] = [];
        for (let item = 0; item < take; item += 1) {
            const face = faces[first + item];
            const state = states[first + item];
            if (!state) {
                absent += 1;
                continue;
            }
            if (state.mtimeNs > info.mtimeNs) {
                newer += 1;
                continue;
            }
            const vector = new Float32Array(buffer.buffer, buffer.byteOffset + item * dim * 4, dim);
            records.push(encodeRecord(face.id, face.face, state, vector));
        }
        await writer.append(records);
    }
    await writer.close();
    await raw.close();
    process.stderr.write(
        `übernommen ${writer.written} nach ${writer.path}` +
            `${newer ? `, ${newer} Bilder jünger als die Datei ausgelassen` : ""}` +
            `${absent ? `, ${absent} ohne Bild` : ""}\n`,
    );
}

/**
 * Starts one process per shard and waits for all of them
 *
 * @param count number of shards
 */
async function runParallel(count: number): Promise<void> {
    const args: string[] = [];
    for (let index = 2; index < process.argv.length; index += 1) {
        if (process.argv[index] === "--parallel") index += 1;
        else if (process.argv[index] !== "--prune") args.push(process.argv[index]);
    }
    const codes = await Promise.all(
        Array.from(
            { length: count },
            (_, k) =>
                new Promise<number>((resolve) => {
                    const child = spawn(process.execPath, [process.argv[1], ...args, "--shard", `${k}/${count}`], {
                        stdio: ["ignore", "inherit", "inherit"],
                    });
                    child.on("exit", (code) => resolve(code ?? 1));
                }),
        ),
    );
    if (codes.some((code) => code !== 0)) throw new Error(`Shards mit Fehler beendet: ${codes.join(", ")}`);
}

async function main(): Promise<void> {
    const identity = await storeIdentity();
    const faces = await readFaces();

    if (prune && shard) throw new Error("--prune nur ohne --shard");
    if (importRows && (shard || parallel > 0)) throw new Error("--import-rows nur ohne --shard und --parallel");
    if (parallel > 0 && !dryRun) {
        if (shard) throw new Error("--parallel und --shard schließen einander aus");
        await runParallel(parallel);
    }

    let store = await openStore(storeDir, identity);
    process.stderr.write(`${spec.id} aus ${modelPath}, ${variant}, Katalog ${facesPath()}\n`);
    if (importRows) {
        await importRawRows(store, faces);
        await store.close();
        store = await openStore(storeDir, identity);
    }

    let plan = await planStore(store, faces, { verifyImages });
    report(plan, store, faces.length);

    const mine = (face: FaceRef) => !shard || shardOf(face.id, shardCount) === shardIndex;
    const todo = [...plan.changed, ...plan.fresh].filter(mine);
    const capped = limit > 0 ? todo.slice(0, limit) : todo;
    const refresh = plan.refresh.filter((entry) => mine(entry.face));

    if (!dryRun && parallel === 0 && (capped.length > 0 || refresh.length > 0)) {
        if (refresh.length > 0) {
            const writer = await createSegment(store, "refresh");
            for (let first = 0; first < refresh.length; first += 4096) {
                const part = refresh.slice(first, first + 4096);
                const vectors = await Promise.all(part.map((entry) => store.readVector(entry.record)));
                await writer.append(
                    part.map((entry, item) => encodeRecord(entry.face.id, entry.face.face, entry.state, vectors[item])),
                );
            }
            await writer.close();
            process.stderr.write(`${refresh.length} Einträge mit neuem Zeitstempel geschrieben\n`);
        }
        let failed: FaceRef[] = [];
        if (capped.length > 0) {
            process.stderr.write(`${shard ? `[${shard}] ` : ""}einzubetten: ${capped.length}\n`);
            const embedder = await createNodeEmbedder(spec, modelPath, threads, variant, !shard);
            failed = await embedAll(store, capped, embedder);
        }
        if (failed.length > 0) {
            process.stderr.write(
                `nicht lesbar (${failed.length}): ${failed
                    .slice(0, 10)
                    .map((face) => face.image)
                    .join(", ")}\n`,
            );
        }
        await store.close();
        if (shard) return;
        store = await openStore(storeDir, identity);
        plan = await planStore(store, faces);
        report(plan, store, faces.length);
    }

    if (prune && !dryRun) {
        const { before, after } = await compactStore(store, [...plan.valid.values()]);
        process.stderr.write(`bereinigt: ${before} Einträge, jetzt ${after}, entfernt ${before - after}\n`);
    } else {
        await store.close();
    }
    if (!shard) process.stderr.write(`Weiter mit: pnpm run scan:pack -- --store ${storeDir}\n`);
}

await main();
