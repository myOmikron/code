//! Reference vectors keyed by face identity: what `scan:embed` writes and `scan:pack` reads.
//!
//! A store is a directory of segment files. Every segment starts with a 4096 byte header (the
//! magic `SCANVEC1`, a little-endian u32 length and that many bytes of JSON naming the model,
//! the model file's sha256, the preprocessing, pooling and dimension) followed by fixed-size
//! records:
//!
//! | offset      | bytes   | field                                              |
//! | ----------- | ------- | -------------------------------------------------- |
//! | 0           | 16      | Scryfall id, the UUID's bytes                      |
//! | 16          | 4       | face index, u32                                    |
//! | 20          | 4       | image file size in bytes, u32                      |
//! | 24          | 8       | image mtime in nanoseconds, i64                    |
//! | 32          | 16      | first 16 bytes of the image's sha256               |
//! | 48          | 4 × dim | the pooled vector, f32                             |
//! | 48 + 4 dim  | 4       | crc32 of everything before it in the record        |
//!
//! All integers are little-endian. A record is valid for a face when its id and face match and
//! its digest is that of the image on disk now; size and mtime only let that be decided without
//! reading the image. Each run appends a new segment, so a crash leaves at most a partial record
//! at the end of the newest one, which readers skip, and a record whose checksum fails is ignored.
//! Several records for one face are fine: the one matching the current image wins.
//!
//! `scripts/pack-embedding-index.py` reads the same format; change both together.
import { createHash } from "node:crypto";
import { mkdir, open, readdir, rename, rm } from "node:fs/promises";
import type { FileHandle } from "node:fs/promises";
import { join } from "node:path";
import { crc32 } from "node:zlib";

/** Size of the segment header; records start here. */
export const HEADER_BYTES = 4096;
/** First bytes of every segment. */
export const MAGIC = "SCANVEC1";
/** Bytes of a record before its vector. */
const RECORD_HEAD = 48;
/** Records read per chunk while scanning a segment. */
const SCAN_CHUNK = 4096;

/**
 * Everything that puts a vector into a different space, stored in each segment's header.
 *
 * Two stores with different identities are different stores; a segment whose identity does not
 * match the store it is opened as is refused.
 */
export type StoreIdentity = {
    formatVersion: 1;
    /** The embedding model's id, `EMBEDDING_MODEL.id` */
    model: string;
    /** Base name of the ONNX file, which the index manifest carries */
    modelFile: string;
    /** sha256 of the ONNX file, hex */
    modelSha256: string;
    preprocessing: string;
    pooling: string;
    /** Length of the pooled vector */
    dim: number;
    /** Directory under `public/data/` the packed index goes to by default */
    index: string;
};

/**
 * A face of the current catalogue, as the store needs it
 */
export type FaceRef = {
    /** Scryfall id of the printing */
    id: string;
    face: number;
    /** Absolute path of its image */
    image: string;
};

/**
 * What a vector says about the image it was made from
 */
export type ImageState = {
    bytes: number;
    mtimeNs: bigint;
    /** First 16 bytes of the file's sha256, hex */
    digest: string;
};

/**
 * One record as found in a segment
 */
export type StoredRecord = ImageState & {
    id: string;
    face: number;
    /** File name of the segment */
    segment: string;
    /** Byte offset of the record in its segment */
    offset: number;
};

/**
 * Raised when a segment was written for another model, model file, preprocessing or dimension
 */
export class IdentityMismatch extends Error {}

/**
 * The key a face is stored under
 *
 * @param id Scryfall id
 * @param face face index
 * @returns the key
 */
export function faceKey(id: string, face: number): string {
    return `${id}/${face}`;
}

/**
 * Size of one record
 *
 * @param dim vector length
 * @returns bytes
 */
export function recordBytes(dim: number): number {
    return RECORD_HEAD + 4 * dim + 4;
}

/**
 * The digest a record carries for an image
 *
 * @param bytes the image file's content
 * @returns 32 hex characters
 */
export function imageDigest(bytes: Uint8Array): string {
    return createHash("sha256").update(bytes).digest("hex").slice(0, 32);
}

/**
 * Which of `count` shards a printing belongs to.
 *
 * Taken from the id rather than from a position in some list, so every process agrees on it no
 * matter what the others have already written.
 *
 * @param id Scryfall id
 * @param count number of shards
 * @returns the shard, from 0
 */
export function shardOf(id: string, count: number): number {
    return Number.parseInt(id.slice(0, 8), 16) % count;
}

/**
 * The bytes of a UUID
 *
 * @param id a UUID in its usual notation
 * @returns 16 bytes
 */
function uuidBytes(id: string): Buffer {
    const hex = id.replaceAll("-", "").toLowerCase();
    if (!/^[0-9a-f]{32}$/.test(hex)) throw new Error(`"${id}" ist keine UUID`);
    return Buffer.from(hex, "hex");
}

/**
 * A UUID in its usual notation
 *
 * @param bytes 16 bytes
 * @returns the id
 */
function uuidString(bytes: Buffer): string {
    const hex = bytes.toString("hex");
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

/**
 * Encodes one record
 *
 * @param id Scryfall id
 * @param face face index
 * @param image the image the vector was made from
 * @param vector the pooled vector
 * @returns the record's bytes
 */
export function encodeRecord(id: string, face: number, image: ImageState, vector: Float32Array): Buffer {
    const size = recordBytes(vector.length);
    const record = Buffer.alloc(size);
    uuidBytes(id).copy(record, 0);
    record.writeUInt32LE(face, 16);
    record.writeUInt32LE(image.bytes, 20);
    record.writeBigInt64LE(image.mtimeNs, 24);
    Buffer.from(image.digest, "hex").copy(record, 32);
    Buffer.from(vector.buffer, vector.byteOffset, vector.byteLength).copy(record, RECORD_HEAD);
    record.writeUInt32LE(crc32(record.subarray(0, size - 4)), size - 4);
    return record;
}

/**
 * The header of a segment
 *
 * @param identity what the segment holds
 * @returns {@link HEADER_BYTES} bytes
 */
function encodeHeader(identity: StoreIdentity): Buffer {
    const json = Buffer.from(JSON.stringify(identity), "utf8");
    if (12 + json.length > HEADER_BYTES) throw new Error("Kopf des Vektorspeichers zu groß");
    const header = Buffer.alloc(HEADER_BYTES);
    header.write(MAGIC, 0, "latin1");
    header.writeUInt32LE(json.length, 8);
    json.copy(header, 12);
    return header;
}

/**
 * Names the identity fields two stores disagree on
 *
 * @param found what a segment says
 * @param expected what the store is opened as
 * @returns one line per differing field, empty when they agree
 */
function identityDiff(found: Record<string, unknown>, expected: StoreIdentity): string[] {
    return Object.keys(expected)
        .filter((key) => found[key] !== expected[key as keyof StoreIdentity])
        .map(
            (key) =>
                `${key}: ${JSON.stringify(found[key])} statt ${JSON.stringify(expected[key as keyof StoreIdentity])}`,
        );
}

/**
 * An opened store: every valid record of every segment, without the vectors
 */
export type VectorStore = {
    dir: string;
    identity: StoreIdentity;
    recordSize: number;
    /** Records per face key, in segment and write order */
    records: Map<string, StoredRecord[]>;
    /** Segment file names, oldest first */
    segments: string[];
    /** Records whose checksum failed */
    damaged: number;
    /** Segments that end in a partial record */
    torn: number;
    /**
     * Reads a record's vector
     *
     * @param record from {@link VectorStore.records}
     * @returns the vector
     */
    readVector(record: StoredRecord): Promise<Float32Array>;
    /**
     * Reads a record's bytes as stored
     *
     * @param record from {@link VectorStore.records}
     * @returns the record
     */
    readRecord(record: StoredRecord): Promise<Buffer>;
    /** Closes the files {@link VectorStore.readVector} opened */
    close(): Promise<void>;
};

/**
 * Opens a store, creating its directory if needed.
 *
 * @param dir the store directory
 * @param identity what its vectors must have been made with
 * @returns the store
 * @throws IdentityMismatch when a segment was written for anything else
 */
export async function openStore(dir: string, identity: StoreIdentity): Promise<VectorStore> {
    await mkdir(dir, { recursive: true });
    const recordSize = recordBytes(identity.dim);
    const segments = (await readdir(dir)).filter((name) => name.endsWith(".vec")).sort();
    const records = new Map<string, StoredRecord[]>();
    let damaged = 0;
    let torn = 0;

    for (const segment of segments) {
        const handle = await open(join(dir, segment), "r");
        try {
            const size = (await handle.stat()).size;
            const header = Buffer.alloc(HEADER_BYTES);
            await handle.read(header, 0, HEADER_BYTES, 0);
            if (size < HEADER_BYTES || header.toString("latin1", 0, 8) !== MAGIC) {
                throw new IdentityMismatch(`${join(dir, segment)} ist kein Vektorspeicher`);
            }
            const found = JSON.parse(header.toString("utf8", 12, 12 + header.readUInt32LE(8)));
            const diff = identityDiff(found, identity);
            if (diff.length > 0) {
                throw new IdentityMismatch(
                    `${join(dir, segment)} gehört zu anderen Vektoren:\n  ${diff.join("\n  ")}\n` +
                        "Ein anderes Modell braucht einen eigenen Speicher (--store).",
                );
            }
            const count = Math.floor((size - HEADER_BYTES) / recordSize);
            if ((size - HEADER_BYTES) % recordSize !== 0) torn += 1;
            const chunk = Buffer.alloc(recordSize * SCAN_CHUNK);
            for (let first = 0; first < count; first += SCAN_CHUNK) {
                const take = Math.min(SCAN_CHUNK, count - first);
                const base = HEADER_BYTES + first * recordSize;
                await handle.read(chunk, 0, take * recordSize, base);
                for (let item = 0; item < take; item += 1) {
                    const at = item * recordSize;
                    const stored = chunk.readUInt32LE(at + recordSize - 4);
                    if (crc32(chunk.subarray(at, at + recordSize - 4)) !== stored) {
                        damaged += 1;
                        continue;
                    }
                    const record: StoredRecord = {
                        id: uuidString(chunk.subarray(at, at + 16)),
                        face: chunk.readUInt32LE(at + 16),
                        bytes: chunk.readUInt32LE(at + 20),
                        mtimeNs: chunk.readBigInt64LE(at + 24),
                        digest: chunk.toString("hex", at + 32, at + 48),
                        segment,
                        offset: base + at,
                    };
                    const key = faceKey(record.id, record.face);
                    const list = records.get(key);
                    if (list) list.push(record);
                    else records.set(key, [record]);
                }
            }
        } finally {
            await handle.close();
        }
    }

    const handles = new Map<string, Promise<FileHandle>>();
    const readRecord = async (record: StoredRecord): Promise<Buffer> => {
        let opening = handles.get(record.segment);
        if (!opening) {
            opening = open(join(dir, record.segment), "r");
            handles.set(record.segment, opening);
        }
        const handle = await opening;
        const buffer = Buffer.alloc(recordSize);
        await handle.read(buffer, 0, recordSize, record.offset);
        return buffer;
    };

    return {
        dir,
        identity,
        recordSize,
        records,
        segments,
        damaged,
        torn,
        readRecord,
        readVector: async (record) => {
            const buffer = await readRecord(record);
            return new Float32Array(
                buffer.buffer.slice(buffer.byteOffset + RECORD_HEAD, buffer.byteOffset + recordSize - 4),
            );
        },
        close: async () => {
            for (const opening of handles.values()) await (await opening).close();
            handles.clear();
        },
    };
}

/**
 * A segment being written
 */
export type SegmentWriter = {
    /** Absolute path of the segment */
    path: string;
    /** Records written so far */
    written: number;
    /**
     * Appends records, in one write
     *
     * @param records from {@link encodeRecord}
     */
    append(records: Buffer[]): Promise<void>;
    close(): Promise<void>;
};

/**
 * Starts a new segment. Its records count as soon as they are written, so an interrupted run
 * keeps everything up to its last complete record.
 *
 * @param store where it goes
 * @param label added to the file name, e.g. the shard
 * @returns the writer
 */
export async function createSegment(store: VectorStore, label = ""): Promise<SegmentWriter> {
    const stamp = new Date().toISOString().replace(/[-:.]/g, "");
    const path = join(store.dir, `${stamp}-${process.pid}${label ? `-${label}` : ""}.vec`);
    const handle = await open(path, "wx");
    await handle.write(encodeHeader(store.identity), 0, HEADER_BYTES, 0);
    let position = HEADER_BYTES;
    const writer: SegmentWriter = {
        path,
        written: 0,
        append: async (records) => {
            if (records.length === 0) return;
            const buffer = Buffer.concat(records);
            await handle.write(buffer, 0, buffer.length, position);
            position += buffer.length;
            writer.written += records.length;
        },
        close: () => handle.close(),
    };
    return writer;
}

/**
 * Reads what a vector of an image would record, or null when the image is not there
 *
 * @param path the image
 * @param withDigest whether to read the file and hash it, or only stat it
 * @returns the state, with an empty digest when not hashed
 */
export async function readImageState(path: string, withDigest: boolean): Promise<ImageState | null> {
    const handle = await open(path, "r").catch(() => null);
    if (!handle) return null;
    try {
        const info = await handle.stat({ bigint: true });
        const digest = withDigest ? imageDigest(await handle.readFile()) : "";
        return { bytes: Number(info.size), mtimeNs: info.mtimeNs, digest };
    } finally {
        await handle.close();
    }
}

/**
 * Reads an image for embedding, together with the state its record will carry
 *
 * @param path the image
 * @returns its content and state, or null when it cannot be read
 */
export async function loadImage(path: string): Promise<{ content: Buffer; state: ImageState } | null> {
    const handle = await open(path, "r").catch(() => null);
    if (!handle) return null;
    try {
        const info = await handle.stat({ bigint: true });
        const content = await handle.readFile();
        return { content, state: { bytes: content.length, mtimeNs: info.mtimeNs, digest: imageDigest(content) } };
    } finally {
        await handle.close();
    }
}

/**
 * Runs an async function over items with bounded concurrency, keeping their order
 *
 * @param items inputs
 * @param limit how many at once
 * @param run the work
 * @returns the results, in input order
 */
export async function mapLimit<T, R>(items: T[], limit: number, run: (item: T) => Promise<R>): Promise<R[]> {
    const results = new Array<R>(items.length);
    let next = 0;
    const worker = async () => {
        while (next < items.length) {
            const index = next;
            next += 1;
            results[index] = await run(items[index]);
        }
    };
    await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
    return results;
}

/**
 * What a store holds for the current catalogue
 */
export type Plan = {
    /** The record that is valid for each face that has one, keyed by {@link faceKey} */
    valid: Map<string, StoredRecord>;
    /** Faces whose image is unchanged in content but not in size or mtime; their record is rewritten */
    refresh: { face: FaceRef; record: StoredRecord; state: ImageState }[];
    /** Faces without any record */
    fresh: FaceRef[];
    /** Faces whose records were all made from a different image */
    changed: FaceRef[];
    /** Faces whose image is not on disk */
    noImage: FaceRef[];
    /** Keys with records but no face in the catalogue */
    orphans: number;
};

/**
 * Decides, for every face of the catalogue, whether the store holds a vector of its current image.
 *
 * A record whose size and mtime match the image is taken without reading it. Otherwise the image
 * is hashed and a record with that digest is taken, the newest one if several are.
 *
 * @param store the opened store
 * @param faces the catalogue
 * @param options `verifyImages` hashes every image instead of trusting size and mtime
 * @returns the plan
 */
export async function planStore(
    store: VectorStore,
    faces: FaceRef[],
    options: { verifyImages?: boolean; concurrency?: number } = {},
): Promise<Plan> {
    const plan: Plan = { valid: new Map(), refresh: [], fresh: [], changed: [], noImage: [], orphans: 0 };
    const wanted = new Set<string>();
    const outcomes = await mapLimit(faces, options.concurrency ?? 32, async (face) => {
        const key = faceKey(face.id, face.face);
        wanted.add(key);
        const records = store.records.get(key);
        if (!records) {
            const present = await readImageState(face.image, false);
            return present ? { kind: "fresh" as const } : { kind: "noImage" as const };
        }
        const quick = await readImageState(face.image, false);
        if (!quick) return { kind: "noImage" as const };
        const newestFirst = [...records].reverse();
        if (!options.verifyImages) {
            const same = newestFirst.find((record) => record.bytes === quick.bytes && record.mtimeNs === quick.mtimeNs);
            if (same) return { kind: "valid" as const, record: same };
        }
        const state = await readImageState(face.image, true);
        if (!state) return { kind: "noImage" as const };
        const match = newestFirst.find((record) => record.digest === state.digest);
        if (!match) return { kind: "changed" as const };
        if (match.bytes === state.bytes && match.mtimeNs === state.mtimeNs)
            return { kind: "valid" as const, record: match };
        return { kind: "refresh" as const, record: match, state };
    });

    faces.forEach((face, index) => {
        const outcome = outcomes[index];
        const key = faceKey(face.id, face.face);
        switch (outcome.kind) {
            case "valid":
                plan.valid.set(key, outcome.record);
                break;
            case "refresh":
                plan.valid.set(key, outcome.record);
                plan.refresh.push({ face, record: outcome.record, state: outcome.state });
                break;
            case "fresh":
                plan.fresh.push(face);
                break;
            case "changed":
                plan.changed.push(face);
                break;
            case "noImage":
                plan.noImage.push(face);
                break;
        }
    });
    for (const key of store.records.keys()) if (!wanted.has(key)) plan.orphans += 1;
    return plan;
}

/**
 * Rewrites a store as one segment holding exactly the given records.
 *
 * The new segment is complete and synced before it is renamed into place and before any old one
 * is deleted, so an interruption leaves either the old store or the old and the new side by side,
 * which reads the same.
 *
 * @param store the opened store; closed afterwards
 * @param keep the records to carry over
 * @returns how many records the store held and holds now
 */
export async function compactStore(
    store: VectorStore,
    keep: StoredRecord[],
): Promise<{ before: number; after: number }> {
    const before = [...store.records.values()].reduce((sum, list) => sum + list.length, 0);
    const stamp = new Date().toISOString().replace(/[-:.]/g, "");
    const name = `${stamp}-${process.pid}-compact.vec`;
    const temporary = join(store.dir, `${name}.tmp`);
    for (const name of await readdir(store.dir)) {
        if (name.endsWith(".vec.tmp")) await rm(join(store.dir, name));
    }
    const handle = await open(temporary, "wx");
    try {
        await handle.write(encodeHeader(store.identity), 0, HEADER_BYTES, 0);
        let position = HEADER_BYTES;
        for (let first = 0; first < keep.length; first += SCAN_CHUNK) {
            const chunk = await Promise.all(
                keep.slice(first, first + SCAN_CHUNK).map((record) => store.readRecord(record)),
            );
            const buffer = Buffer.concat(chunk);
            await handle.write(buffer, 0, buffer.length, position);
            position += buffer.length;
        }
        await handle.sync();
    } catch (error) {
        await handle.close();
        await rm(temporary, { force: true });
        throw error;
    }
    await handle.close();
    await store.close();
    await rename(temporary, join(store.dir, name));
    for (const segment of store.segments) await rm(join(store.dir, segment));
    return { before, after: keep.length };
}
