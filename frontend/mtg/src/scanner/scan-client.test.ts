import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/** The parts of a Worker the scan client touches */
type FakeWorker = {
    postMessage: ReturnType<typeof vi.fn>;
    terminate: ReturnType<typeof vi.fn>;
    onmessage: (event: { data: unknown }) => void;
    onerror: ((event: { message: string; preventDefault: () => void }) => void) | null;
};

const targets: FakeWorker[] = [];

beforeEach(() => {
    vi.resetModules();
    targets.length = 0;
    vi.stubGlobal(
        "Worker",
        /**
         *
         */
        class {
            postMessage = vi.fn();
            terminate = vi.fn();
            onerror = null;
            onmessage = (_event: { data: unknown }) => {};
            /**
             *
             */
            constructor() {
                targets.push(this);
            }
        },
    );
});
afterEach(() => vi.unstubAllGlobals());

describe("live frame progress", () => {
    it("clears the cached backend verdict and reloads for an explicit WebGPU retry", async () => {
        const removeItem = vi.fn();
        const reload = vi.fn();
        vi.stubGlobal("localStorage", { removeItem });
        vi.stubGlobal("window", { location: { reload } });
        const { retryWebGpu } = await import("./scan-client");
        retryWebGpu();
        expect(removeItem).toHaveBeenCalledWith("scanner.webgpu-strategy.v2.dhv-embed");
        expect(reload).toHaveBeenCalledOnce();
    });

    it("can retry when browser storage is blocked", async () => {
        const reload = vi.fn();
        vi.stubGlobal("localStorage", {
            removeItem: () => {
                throw new Error("blocked");
            },
        });
        vi.stubGlobal("window", { location: { reload } });
        const { retryWebGpu } = await import("./scan-client");
        retryWebGpu();
        expect(reload).toHaveBeenCalledOnce();
    });

    it("delivers geometry early without completing the scan or keeping the listener after completion", async () => {
        const { scanLiveFrame } = await import("./scan-client");
        const detected = vi.fn();
        let finished = false;
        const result = scanLiveFrame({} as ImageBitmap, false, "en", [], 0.75, detected);
        void result.then(() => {
            finished = true;
        });
        const target = targets[0];
        const { id } = target.postMessage.mock.calls[0][0];
        const geometry = { quad: null, fromGuide: true };
        target.onmessage({ data: { type: "detected", id, detection: geometry } });
        await Promise.resolve();
        expect(detected).toHaveBeenCalledWith(geometry);
        expect(finished).toBe(false);
        target.onmessage({ data: { type: "live", id, outcome: null } });
        await result;
        expect(finished).toBe(true);
        target.onmessage({ data: { type: "detected", id, detection: geometry } });
        expect(detected).toHaveBeenCalledOnce();
    });

    it("removes the geometry listener when recognition fails", async () => {
        const { scanLiveFrame } = await import("./scan-client");
        const detected = vi.fn();
        const result = scanLiveFrame({} as ImageBitmap, false, "en", [], 0, detected);
        const target = targets[0];
        const { id } = target.postMessage.mock.calls[0][0];
        const rejected = expect(result).rejects.toThrow("failed");
        target.onmessage({ data: { type: "error", id, message: "failed" } });
        await rejected;
        target.onmessage({ data: { type: "detected", id, detection: {} } });
        expect(detected).not.toHaveBeenCalled();
    });
});

describe("worker startup", () => {
    beforeEach(() => vi.stubGlobal("localStorage", { getItem: () => null, setItem: () => undefined }));

    it("fails the load when the worker never comes up, and starts a fresh one on retry", async () => {
        const { loadScanner } = await import("./scan-client");
        const first = loadScanner();
        const rejected = expect(first).rejects.toThrow("Der Scanner konnte nicht starten: SyntaxError");
        targets[0].onerror?.({ message: "SyntaxError", preventDefault: () => undefined });
        await rejected;
        expect(targets[0].terminate).toHaveBeenCalledOnce();

        void loadScanner();
        expect(targets).toHaveLength(2);
    });

    it("keeps a worker that already answered", async () => {
        const { loadScanner } = await import("./scan-client");
        void loadScanner();
        const target = targets[0];
        const { id } = target.postMessage.mock.calls[0][0];
        target.onmessage({ data: { type: "progress", id, progress: { stage: "manifest" } } });
        target.onerror?.({ message: "late", preventDefault: () => undefined });
        expect(target.terminate).not.toHaveBeenCalled();
    });
});

describe("embedding model", () => {
    /**
     * A localStorage over a plain map
     *
     * @param entries what is already stored
     * @returns the stub and its map
     */
    function storage(entries: Record<string, string> = {}) {
        const values = new Map(Object.entries(entries));
        const stub = {
            getItem: (key: string) => values.get(key) ?? null,
            setItem: (key: string, value: string) => void values.set(key, value),
            removeItem: (key: string) => void values.delete(key),
        };
        vi.stubGlobal("localStorage", stub);
        return values;
    }

    it("asks the worker to load without naming a model", async () => {
        storage({ "scanner.embedding-model": "dinov2-small" });
        const { loadScanner } = await import("./scan-client");
        void loadScanner();
        const message = targets[0].postMessage.mock.calls[0][0];
        expect(message).toMatchObject({ type: "load", strategy: "full" });
        expect("model" in message).toBe(false);
    });

    it("sizes the first download from dhv-embed's index", async () => {
        storage();
        const fetched: string[] = [];
        vi.stubGlobal(
            "fetch",
            vi.fn(async (url: string) => {
                fetched.push(url);
                return {
                    ok: true,
                    json: async () => ({ version: "v", bytes: { "vectors.i8": 50e6, "cards.json.gz": 30e6 } }),
                };
            }),
        );
        vi.stubGlobal("caches", { match: async () => undefined });
        const { inspectScanDownload } = await import("./scan-client");
        expect(await inspectScanDownload()).toEqual({ total: 80e6, cached: false });
        expect(fetched).toEqual(["/data/scan-index-dhv/manifest.json"]);
    });

    it("keeps the WebGPU verdict under the key dhv-embed had beside DINOv2", async () => {
        const values = storage();
        const { loadScanner, STRATEGY_KEY } = await import("./scan-client");
        expect(STRATEGY_KEY).toBe("scanner.webgpu-strategy.v2.dhv-embed");
        const status = loadScanner();
        const { id } = targets[0].postMessage.mock.calls[0][0];
        targets[0].onmessage({ data: { type: "ready", id, printings: 1, backend: "wasm", runtime: "1.0" } });
        expect((await status).model).toBe("dhv-embed");
        expect(values.get(STRATEGY_KEY)).toBe("1.0 no-subgroups");
    });

    it("clears only that verdict on a retry", async () => {
        const values = storage({ "scanner.webgpu-strategy.v2.dhv-embed": "1.0 off", "scanner.debug-tuning.v2": "{}" });
        vi.stubGlobal("window", { location: { reload: vi.fn() } });
        const { retryWebGpu } = await import("./scan-client");
        retryWebGpu();
        expect([...values.keys()]).toEqual(["scanner.debug-tuning.v2"]);
    });
});

describe("scanner tuning", () => {
    it("sends no tuning for the shipped behaviour and an Admin's tuning with every frame", async () => {
        const { scanLiveFrame } = await import("./scan-client");
        const { sanitizeTuning, withSetting } = await import("./scanner-tuning");
        void scanLiveFrame({} as ImageBitmap);
        const tuning = withSetting(sanitizeTuning({}), { group: "gate", key: "motionPerTime" }, true);
        void scanLiveFrame({} as ImageBitmap, false, "en", [], 0, undefined, tuning);
        const [shipped, tuned] = targets[0].postMessage.mock.calls.map(([message]) => message);
        expect("tuning" in shipped).toBe(false);
        expect(tuned.tuning).toBe(tuning);
        expect(structuredClone(tuned.tuning)).toEqual(tuning);
    });

    it("passes the readout on and copies the last frame out with its sequence", async () => {
        const { lastScanFrame, scanLiveFrame } = await import("./scan-client");
        const live = scanLiveFrame({} as ImageBitmap);
        const target = targets[0];
        const readout = { sequence: 7, stage: "refused" };
        target.onmessage({ data: { type: "live", id: target.postMessage.mock.calls[0][0].id, readout } });
        expect((await live).readout).toEqual(readout);

        const copy = lastScanFrame();
        const frame = { width: 2, height: 2 };
        const { id } = target.postMessage.mock.calls[1][0];
        target.onmessage({ data: { type: "frame", id, frame, sequence: 7 } });
        expect(await copy).toEqual({ frame, sequence: 7 });
    });
});
