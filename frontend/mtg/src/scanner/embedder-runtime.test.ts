import { afterEach, beforeEach, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
    wasm: vi.fn(),
    gpu: vi.fn(),
    env: { wasm: { numThreads: 0 }, versions: { web: "test" } },
    TensorShapes: [] as unknown[][],
}));
vi.mock("onnxruntime-web/wasm", () => ({
    env: mocks.env,
    Tensor: vi.fn(function (...args: unknown[]) {
        mocks.TensorShapes.push(args);
    }),
    InferenceSession: { create: mocks.wasm },
}));
vi.mock("onnxruntime-web/webgpu", () => ({
    env: mocks.env,
    Tensor: vi.fn(),
    InferenceSession: { create: mocks.gpu },
}));

beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    vi.stubGlobal("self", { crossOriginIsolated: true });
    const session = {
        inputNames: ["input"],
        outputNames: ["output"],
        run: vi.fn(async () => ({
            output: { dims: [1, 2, 384], getData: async () => new Float32Array(768).fill(1) },
        })),
        release: vi.fn(),
    };
    mocks.wasm.mockResolvedValue(session);
    mocks.gpu.mockResolvedValue(session);
});
afterEach(() => vi.unstubAllGlobals());

it("uses the non-JSEP runtime and one thread on iPhone, even when WebGPU was requested", async () => {
    vi.stubGlobal("navigator", { userAgent: "iPhone AppleWebKit/605.1.15", hardwareConcurrency: 6 });
    const { loadEmbedder } = await import("./embedder");
    const model = await loadEmbedder(undefined, "full", "dinov2-small");
    expect(model.backend).toBe("wasm");
    expect(mocks.wasm).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({ executionProviders: ["wasm"] }),
    );
    expect(mocks.gpu).not.toHaveBeenCalled();
    expect(mocks.env.wasm.numThreads).toBe(1);
});

it("retains the WebGPU runtime on Android", async () => {
    vi.stubGlobal("navigator", { userAgent: "Android AppleWebKit/537.36 Chrome/130", hardwareConcurrency: 8 });
    const { loadEmbedder } = await import("./embedder");
    const model = await loadEmbedder(undefined, "full", "dinov2-small");
    expect(model.backend).toBe("webgpu");
    expect(mocks.gpu).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({ executionProviders: ["webgpu"] }),
    );
    expect(mocks.wasm).not.toHaveBeenCalled();
    expect(mocks.env.wasm.numThreads).toBe(4);
});

it("loads dhv-embed from its own file with its own input geometry", async () => {
    vi.stubGlobal("navigator", { userAgent: "iPhone AppleWebKit/605.1.15", hardwareConcurrency: 6 });
    const session = {
        inputNames: ["input"],
        outputNames: ["embedding"],
        run: vi.fn(async () => ({
            embedding: { dims: [1, 256], getData: async () => new Float32Array(256).fill(1 / 16) },
        })),
        release: vi.fn(),
    };
    mocks.wasm.mockResolvedValue(session);
    const { loadEmbedder } = await import("./embedder");
    const model = await loadEmbedder(undefined, "full", "dhv-embed");
    expect(model.model).toBe("dhv-embed");
    expect(mocks.wasm).toHaveBeenCalledWith("/models/mtg_embed_fp32.onnx", expect.any(Object));
    const shapes = (mocks.TensorShapes as unknown[][]).map((call) => call[2]);
    expect(shapes).toContainEqual([1, 3, 448, 320]);
});
