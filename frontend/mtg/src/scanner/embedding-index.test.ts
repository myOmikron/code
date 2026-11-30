import { describe, expect, it } from "vitest";
import { createEmbeddingIndex } from "./embedding-index";
import type { IndexBuffers, IndexManifest } from "./embedding-index";

/**
 * A two-row index whose manifest says it was built a given way
 *
 * @param manifest what differs from a dhv-embed index
 * @returns the buffers
 */
function buffers(manifest: Partial<IndexManifest>): IndexBuffers {
    const sourceDim = manifest.sourceDim ?? 256;
    const dim = 2;
    const projection = new Float32Array((dim + 1) * sourceDim);
    projection[sourceDim] = 1;
    projection[2 * sourceDim + 1] = 1;
    return {
        manifest: {
            formatVersion: 1,
            model: "dhv-embed",
            modelFile: "mtg_embed_fp32.onnx",
            preprocessing: "bilinear448x320",
            sourceDim,
            dim,
            count: 2,
            scale: 100,
            ...manifest,
        },
        projection: projection.buffer,
        vectors: new Int8Array([100, 0, 0, 100]).buffer,
        cards: [
            { i: "a", n: "Alpha", s: "aaa", c: "1", l: "en", f: 0 },
            { i: "b", n: "Beta", s: "bbb", c: "2", l: "en", f: 0 },
        ],
    };
}

/** The manifest of the DINOv2 index earlier asset images shipped. */
const dinov2: Partial<IndexManifest> = {
    model: "dinov2-small",
    modelFile: undefined,
    preprocessing: "area224",
    sourceDim: 768,
};

describe("model and index pairing", () => {
    it("opens a dhv-embed index", () => {
        const index = createEmbeddingIndex(buffers({}));
        const query = new Float32Array(256);
        query[1] = 1;
        expect(index.search(index.project(query), 1)[0].printing.name).toBe("Beta");
    });

    it("refuses the DINOv2 index", () => {
        expect(() => createEmbeddingIndex(buffers(dinov2))).toThrow('"dinov2-small"');
    });

    it("refuses an index built with another export of the model", () => {
        expect(() => createEmbeddingIndex(buffers({ modelFile: "mtg_embed_int8.onnx" }))).toThrow(
            "mtg_embed_int8.onnx",
        );
        expect(() => createEmbeddingIndex(buffers({}), { modelFile: "mtg_embed_int8.onnx" })).toThrow(
            "mtg_embed_fp32.onnx",
        );
        expect(() =>
            createEmbeddingIndex(buffers({ modelFile: "mtg_embed_int8.onnx" }), { modelFile: "mtg_embed_int8.onnx" }),
        ).not.toThrow();
    });

    it("refuses an index that does not say which model file it was built with", () => {
        expect(() => createEmbeddingIndex(buffers({ modelFile: undefined }))).toThrow("unbekannt");
    });

    it("refuses an index built with other preprocessing", () => {
        expect(() => createEmbeddingIndex(buffers({ preprocessing: "area224" }))).toThrow("bilinear448x320");
    });

    it("refuses an index whose source vectors are not the model's length", () => {
        expect(() => createEmbeddingIndex(buffers({ sourceDim: 768 }))).toThrow("768");
    });

    it("refuses a manifest that names no model", () => {
        expect(() => createEmbeddingIndex(buffers({ model: undefined }))).toThrow("unbekannt");
    });
});

describe("name matching", () => {
    /**
     * An index holding Findar and Windfall
     *
     * @returns the index
     */
    function named() {
        const source = buffers({});
        source.cards = [
            { i: "f", n: "Findar", s: "aaa", c: "1", l: "en", f: 0 },
            { i: "w", n: "Windfall", s: "bbb", c: "2", l: "en", f: 0 },
        ];
        return createEmbeddingIndex(source);
    }

    it("says how a reading matched", () => {
        const index = named();
        expect(index.matchName("Findar")).toEqual({ name: "findar", kind: "exact", distance: 0 });
        expect(index.matchName("Windau")).toEqual({ name: "findar", kind: "fuzzy", distance: 2 });
        expect(index.resolveName("Windau")).toBe("findar");
    });

    it("leaves a misreading unmatched with fuzzy matching off or fewer edits allowed", () => {
        const index = named();
        expect(index.matchName("Windau", { fuzzy: false, maxEdits: 0 }).kind).toBe("none");
        expect(index.matchName("Windau", { fuzzy: true, maxEdits: 1 }).kind).toBe("none");
        expect(index.matchName("Windfal", { fuzzy: false, maxEdits: 0 }).kind).toBe("none");
        expect(index.matchName("Windfal", { fuzzy: true, maxEdits: 1 })).toEqual({
            name: "windfall",
            kind: "fuzzy",
            distance: 1,
        });
    });
});
