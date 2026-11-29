import { afterEach, describe, expect, it, vi } from "vitest";
import { DINOV2_PURGED_KEY, isDinov2Leftover, purgeDinov2Leftovers } from "./dinov2-purge";

const ORIGIN = "https://mtg.example";

/** What a device that scanned with DINOv2 and then with dhv-embed holds, cache by cache. */
const DEVICE: Record<string, string[]> = {
    "scanner-entry": ["/data/scan-index/manifest.json", "/data/scan-index-dhv/manifest.json"],
    "scanner-index": [
        "/data/scan-index/projection.f32?v=aaa",
        "/data/scan-index/vectors.i8?v=aaa",
        "/data/scan-index/cards.json.gz?v=aaa",
    ],
    "scanner-index-dhv": [
        "/data/scan-index-dhv/projection.f32?v=bbb",
        "/data/scan-index-dhv/vectors.i8?v=bbb",
        "/data/scan-index-dhv/cards.json.gz?v=bbb",
    ],
    "scanner-runtime": [
        "/assets/scan-worker-abc.js",
        "/assets/ort-wasm-simd-threaded.jsep-def.wasm",
        "/models/dinov2-small.onnx",
        "/models/mtg_embed_fp32.onnx",
        "/data/scan-index/vectors.i8",
    ],
    "card-index-shards": ["/tesseract/mtg.traineddata.gz"],
};

/** Storage keys of the same device. */
const STORED = {
    "scanner.webgpu-strategy.v2": "1.23.0 off",
    "scanner.webgpu-strategy.v2.dhv-embed": "1.23.0 full",
    "scanner.embedding-model": "dinov2-small",
    "scanner.debug-tuning.v2": "{}",
};

/**
 * A Cache Storage holding the given entries, recording which caches were opened
 *
 * @param entries paths per cache name
 * @returns the stub and the live map behind it
 */
function cacheStorage(entries: Record<string, string[]>) {
    const stores = new Map(
        Object.entries(entries).map(([name, paths]) => [name, new Set(paths.map((path) => `${ORIGIN}${path}`))]),
    );
    const opened: string[] = [];
    const stub = {
        has: vi.fn(async (name: string) => stores.has(name)),
        delete: vi.fn(async (name: string) => stores.delete(name)),
        open: vi.fn(async (name: string) => {
            opened.push(name);
            const urls = stores.get(name) ?? new Set<string>();
            stores.set(name, urls);
            return {
                keys: async () => [...urls].map((url) => ({ url })),
                delete: async (request: { url: string }) => urls.delete(request.url),
            };
        }),
    };
    vi.stubGlobal("caches", stub);
    return { stub, stores, opened };
}

/**
 * A localStorage over a plain map
 *
 * @param entries what is already stored
 * @returns the map behind it
 */
function storage(entries: Record<string, string>) {
    const values = new Map(Object.entries(entries));
    vi.stubGlobal("localStorage", {
        getItem: (key: string) => values.get(key) ?? null,
        setItem: (key: string, value: string) => void values.set(key, value),
        removeItem: (key: string) => void values.delete(key),
    });
    return values;
}

/**
 * What a cache still holds, as paths
 *
 * @param stores the live caches
 * @param name the cache
 * @returns its paths, undefined for a cache that is gone
 */
function paths(stores: Map<string, Set<string>>, name: string): string[] | undefined {
    const urls = stores.get(name);
    return urls && [...urls].map((url) => url.slice(ORIGIN.length));
}

afterEach(() => vi.unstubAllGlobals());

describe("DINOv2 leftovers", () => {
    it("tells DINOv2's model and index apart from dhv-embed's", () => {
        expect(isDinov2Leftover(`${ORIGIN}/models/dinov2-small.onnx`)).toBe(true);
        expect(isDinov2Leftover(`${ORIGIN}/data/scan-index/vectors.i8?v=aaa`)).toBe(true);
        expect(isDinov2Leftover(`${ORIGIN}/data/scan-index/manifest.json`)).toBe(true);
        expect(isDinov2Leftover(`${ORIGIN}/data/scan-index-dhv/vectors.i8?v=bbb`)).toBe(false);
        expect(isDinov2Leftover(`${ORIGIN}/data/scan-index-dhv/manifest.json`)).toBe(false);
        expect(isDinov2Leftover(`${ORIGIN}/models/mtg_embed_fp32.onnx`)).toBe(false);
        expect(isDinov2Leftover(`${ORIGIN}/assets/scan-worker-abc.js`)).toBe(false);
    });

    it("deletes DINOv2's index, model, manifest and storage keys and keeps everything of dhv-embed", async () => {
        const { stores } = cacheStorage(DEVICE);
        const values = storage(STORED);
        await purgeDinov2Leftovers();

        expect(stores.has("scanner-index")).toBe(false);
        expect(paths(stores, "scanner-index-dhv")).toEqual(DEVICE["scanner-index-dhv"]);
        expect(paths(stores, "scanner-entry")).toEqual(["/data/scan-index-dhv/manifest.json"]);
        expect(paths(stores, "scanner-runtime")).toEqual([
            "/assets/scan-worker-abc.js",
            "/assets/ort-wasm-simd-threaded.jsep-def.wasm",
            "/models/mtg_embed_fp32.onnx",
        ]);
        expect(paths(stores, "card-index-shards")).toEqual(DEVICE["card-index-shards"]);

        expect(values.has("scanner.webgpu-strategy.v2")).toBe(false);
        expect(values.has("scanner.embedding-model")).toBe(false);
        expect(values.get("scanner.webgpu-strategy.v2.dhv-embed")).toBe("1.23.0 full");
        expect(values.get("scanner.debug-tuning.v2")).toBe("{}");
        expect(values.get(DINOV2_PURGED_KEY)).toBe("1");
    });

    it("runs once per device", async () => {
        const { stub } = cacheStorage(DEVICE);
        storage({ [DINOV2_PURGED_KEY]: "1" });
        await purgeDinov2Leftovers();
        expect(stub.delete).not.toHaveBeenCalled();
        expect(stub.open).not.toHaveBeenCalled();
    });

    it("leaves a device that never scanned as it was, without creating caches", async () => {
        const { stores, opened } = cacheStorage({ "app-shell": ["/"] });
        const values = storage({});
        await purgeDinov2Leftovers();
        expect(opened).toEqual([]);
        expect([...stores.keys()]).toEqual(["app-shell"]);
        expect(values.get(DINOV2_PURGED_KEY)).toBe("1");
    });

    it("tries again on the next load when Cache Storage fails", async () => {
        const { stub, stores } = cacheStorage(DEVICE);
        const values = storage(STORED);
        stub.open.mockRejectedValueOnce(new Error("SecurityError"));
        await expect(purgeDinov2Leftovers()).resolves.toBeUndefined();
        expect(values.has(DINOV2_PURGED_KEY)).toBe(false);

        await purgeDinov2Leftovers();
        expect(paths(stores, "scanner-runtime")).not.toContain("/models/dinov2-small.onnx");
        expect(values.get(DINOV2_PURGED_KEY)).toBe("1");
    });

    it("still clears the caches when storage is blocked", async () => {
        const { stores } = cacheStorage(DEVICE);
        const blocked = () => {
            throw new Error("blocked");
        };
        vi.stubGlobal("localStorage", { getItem: blocked, setItem: blocked, removeItem: blocked });
        await expect(purgeDinov2Leftovers()).resolves.toBeUndefined();
        expect(stores.has("scanner-index")).toBe(false);
        expect(paths(stores, "scanner-runtime")).not.toContain("/models/dinov2-small.onnx");
    });

    it("clears the storage keys where there is no Cache Storage", async () => {
        const values = storage(STORED);
        await purgeDinov2Leftovers();
        expect(values.has("scanner.embedding-model")).toBe(false);
        expect(values.get(DINOV2_PURGED_KEY)).toBe("1");
    });
});
