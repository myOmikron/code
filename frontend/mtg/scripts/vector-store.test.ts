import { mkdtemp, readdir, readFile, rm, stat, truncate, utimes, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
    HEADER_BYTES,
    IdentityMismatch,
    compactStore,
    createSegment,
    encodeRecord,
    faceKey,
    openStore,
    planStore,
    readImageState,
    recordBytes,
    shardOf,
} from "./vector-store";
import type { FaceRef, StoreIdentity, VectorStore } from "./vector-store";

const IDENTITY: StoreIdentity = {
    formatVersion: 1,
    model: "dhv-embed",
    modelFile: "mtg_embed_fp32.onnx",
    modelSha256: "a".repeat(64),
    preprocessing: "bilinear448x320",
    pooling: "l2",
    dim: 4,
    index: "scan-index-dhv",
};

const A = "00000000-0000-4000-8000-00000000000a";
const B = "00000000-0000-4000-8000-00000000000b";
const C = "00000000-0000-4000-8000-00000000000c";

let dir: string;

beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), "vector-store-"));
});

afterEach(async () => {
    await rm(dir, { recursive: true, force: true });
});

/**
 * Writes an image file and returns the face that points at it
 *
 * @param id Scryfall id
 * @param face face index
 * @param content the file's bytes
 * @returns the face
 */
async function image(id: string, face: number, content: string): Promise<FaceRef> {
    const path = join(dir, `${id}_${face}.jpg`);
    await writeFile(path, content);
    return { id, face, image: path };
}

/**
 * Stores one vector per face, made from each face's current image
 *
 * @param store the store
 * @param faces what to store
 * @param label segment label
 */
async function store(store: VectorStore, faces: FaceRef[], label = ""): Promise<void> {
    const writer = await createSegment(store, label);
    const records = [];
    for (const [index, face] of faces.entries()) {
        const state = await readImageState(face.image, true);
        records.push(encodeRecord(face.id, face.face, state!, new Float32Array([index, face.face, 1, 2])));
    }
    await writer.append(records);
    await writer.close();
}

/**
 * The only segment of the store directory
 *
 * @returns its path
 */
async function onlySegment(): Promise<string> {
    const segments = (await readdir(join(dir, "store"))).filter((name) => name.endsWith(".vec"));
    expect(segments).toHaveLength(1);
    return join(dir, "store", segments[0]);
}

describe("vector store", () => {
    it("looks vectors up by face identity, whatever the catalogue order", async () => {
        const a0 = await image(A, 0, "a front");
        const a1 = await image(A, 1, "a back");
        const b0 = await image(B, 0, "b");
        const c0 = await image(C, 0, "c");
        await store(await openStore(join(dir, "store"), IDENTITY), [a0, a1, b0]);

        const reopened = await openStore(join(dir, "store"), IDENTITY);
        const plan = await planStore(reopened, [c0, b0, a1]);
        expect([...plan.valid.keys()]).toEqual([faceKey(B, 0), faceKey(A, 1)]);
        expect(plan.fresh).toEqual([c0]);
        expect(plan.changed).toEqual([]);
        expect(plan.orphans).toBe(1);
        expect([...(await reopened.readVector(plan.valid.get(faceKey(A, 1))!))]).toEqual([1, 1, 1, 2]);
        expect([...(await reopened.readVector(plan.valid.get(faceKey(B, 0))!))]).toEqual([2, 0, 1, 2]);
        await reopened.close();
    });

    it("refuses a segment written for another model file, preprocessing or dimension", async () => {
        await store(await openStore(join(dir, "store"), IDENTITY), [await image(A, 0, "a")]);
        for (const other of [
            { modelSha256: "b".repeat(64) },
            { modelFile: "mtg_embed_int8.onnx" },
            { preprocessing: "bilinear224" },
            { model: "other-model" },
        ]) {
            await expect(openStore(join(dir, "store"), { ...IDENTITY, ...other })).rejects.toThrow(IdentityMismatch);
        }
        await expect(openStore(join(dir, "store"), { ...IDENTITY, modelSha256: "b".repeat(64) })).rejects.toThrow(
            /modelSha256/,
        );
    });

    it("keeps every complete record of an interrupted write and carries on behind it", async () => {
        const faces = [await image(A, 0, "a"), await image(B, 0, "b"), await image(C, 0, "c")];
        await store(await openStore(join(dir, "store"), IDENTITY), faces);
        const segment = await onlySegment();
        await truncate(segment, HEADER_BYTES + 2 * recordBytes(IDENTITY.dim) + 7);

        const interrupted = await openStore(join(dir, "store"), IDENTITY);
        expect(interrupted.torn).toBe(1);
        const plan = await planStore(interrupted, faces);
        expect(plan.valid.size).toBe(2);
        expect(plan.fresh.map((face) => face.id)).toEqual([C]);

        await store(interrupted, plan.fresh);
        const resumed = await openStore(join(dir, "store"), IDENTITY);
        expect((await planStore(resumed, faces)).valid.size).toBe(3);
        await resumed.close();
    });

    it("ignores a record whose checksum fails", async () => {
        const faces = [await image(A, 0, "a"), await image(B, 0, "b")];
        await store(await openStore(join(dir, "store"), IDENTITY), faces);
        const segment = await onlySegment();
        const bytes = await readFile(segment);
        bytes[HEADER_BYTES + recordBytes(IDENTITY.dim) + 50] ^= 0xff;
        await writeFile(segment, bytes);

        const damaged = await openStore(join(dir, "store"), IDENTITY);
        expect(damaged.damaged).toBe(1);
        const plan = await planStore(damaged, faces);
        expect(plan.fresh.map((face) => face.id)).toEqual([B]);
    });

    it("re-embeds a face whose image changed and keeps one that was only touched", async () => {
        const changed = await image(A, 0, "old scan");
        const touched = await image(B, 0, "same scan");
        await store(await openStore(join(dir, "store"), IDENTITY), [changed, touched]);

        await writeFile(changed.image, "rescanned at a higher resolution");
        const later = new Date(Date.now() + 60_000);
        await utimes(touched.image, later, later);

        const opened = await openStore(join(dir, "store"), IDENTITY);
        const plan = await planStore(opened, [changed, touched]);
        expect(plan.changed).toEqual([changed]);
        expect(plan.valid.has(faceKey(B, 0))).toBe(true);
        expect(plan.refresh.map((entry) => entry.face)).toEqual([touched]);
        expect(plan.refresh[0].state.mtimeNs).toBe((await stat(touched.image, { bigint: true })).mtimeNs);
    });

    it("trusts size and mtime unless asked to hash every image", async () => {
        const face = await image(A, 0, "aaaa");
        const pinned = new Date(Math.floor(Date.now() / 1000) * 1000);
        await utimes(face.image, pinned, pinned);
        await store(await openStore(join(dir, "store"), IDENTITY), [face]);
        await writeFile(face.image, "bbbb");
        await utimes(face.image, pinned, pinned);

        const opened = await openStore(join(dir, "store"), IDENTITY);
        expect((await planStore(opened, [face])).changed).toEqual([]);
        expect((await planStore(opened, [face], { verifyImages: true })).changed).toEqual([face]);
    });

    it("compacts to exactly the records it is given", async () => {
        const faces = [await image(A, 0, "a"), await image(B, 0, "b")];
        const opened = await openStore(join(dir, "store"), IDENTITY);
        await store(opened, faces, "one");
        await writeFile(faces[0].image, "a, replaced");
        await store(opened, [faces[0]], "two");

        const full = await openStore(join(dir, "store"), IDENTITY);
        const plan = await planStore(full, [faces[0]]);
        expect(plan.orphans).toBe(1);
        expect(await compactStore(full, [...plan.valid.values()])).toEqual({ before: 3, after: 1 });

        const compacted = await openStore(join(dir, "store"), IDENTITY);
        expect(compacted.segments).toHaveLength(1);
        const after = await planStore(compacted, faces);
        expect([...after.valid.keys()]).toEqual([faceKey(A, 0)]);
        expect(after.fresh.map((face) => face.id)).toEqual([B]);
        await compacted.close();
    });

    it("puts every printing into exactly one shard, from its id alone", () => {
        const ids = [A, B, C, "ffffffff-0000-4000-8000-000000000000", "7a3b9c01-0000-4000-8000-000000000000"];
        for (const count of [1, 2, 3, 4, 7]) {
            for (const id of ids) {
                const shard = shardOf(id, count);
                expect(shard).toBeGreaterThanOrEqual(0);
                expect(shard).toBeLessThan(count);
                expect(shardOf(id, count)).toBe(shard);
            }
        }
    });
});
