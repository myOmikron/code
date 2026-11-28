import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { EmbeddingIndex, IndexMatch, NameMatch } from "./embedding-index";
import type { Embedder } from "./embedder";
import type { EmbeddingModel } from "./embedding-models";
import { guideRegion, previewFrame } from "./live-pipeline";
import { loadReader } from "./ocr";
import { DEFAULT_SCANNER_TUNING, sanitizeTuning } from "./scanner-tuning";
import type { ScannerTuning } from "./scanner-tuning";

const detection = vi.hoisted(() => ({
    options: [] as unknown[],
    quality: {
        areaFraction: 0.6,
        symmetry: 0.95,
        aspect: 0.95,
        motion: 0,
        sharpness: 600,
        exposure: { mean: 110, clipped: 0 },
    },
    card: {
        quad: {
            topLeft: { x: 0, y: 0 },
            topRight: { x: 60, y: 0 },
            bottomRight: { x: 60, y: 84 },
            bottomLeft: { x: 0, y: 84 },
        },
        areaFraction: 0.6,
        score: 1,
    },
}));

vi.mock("./card-detect", () => ({
    detectCardsIn: async (_pixels: unknown, options: { onPass?: (pass: string) => void }) => {
        detection.options.push(options);
        options.onPass?.("thorough");
        return [detection.card];
    },
    shrinkQuad: (quad: unknown) => quad,
    rectifyCardIn: async () => ({ width: 1, height: 1, data: new Uint8ClampedArray(4) }),
}));
vi.mock("./image-quality", () => ({ measureFrame: async () => detection.quality }));
vi.mock("./ocr", () => ({
    loadReader: vi.fn(async () => ({ model: "test", readTitle: async () => "Windau" })),
}));
vi.mock("./reference-cache", () => ({ loadReferences: vi.fn(), prefetchReferences: vi.fn() }));

/**
 * A candidate of a given printing
 *
 * @param id the printing
 * @param name its card name
 * @param score how well it matched
 * @returns the match
 */
const candidate = (id: string, name: string, score: number): IndexMatch =>
    ({ score, printing: { id, face: 0, name, set: id, collectorNumber: "1", lang: "en" } }) as IndexMatch;

/**
 * Runs one frame against an index where "Windau" fuzzily resolves to Findar.
 *
 * @param tuning the tuning for the frame
 * @param match how the reading resolves
 * @param model the embedding model the frame runs with, DINOv2 by default since it reads titles
 * @returns the preview and the index calls
 */
async function frame(
    tuning: ScannerTuning = DEFAULT_SCANNER_TUNING,
    match: NameMatch = { name: "findar", kind: "fuzzy", distance: 2 },
    model: EmbeddingModel = "dinov2-small",
) {
    const search = vi.fn(() => [candidate("plst", "Windfall", 0.7), candidate("findar-a", "Findar", 0.5)]);
    const searchNamed = vi.fn(() => [candidate("findar-a", "Findar", 0.3)]);
    const matchName = vi.fn(() => match);
    const index = {
        manifest: { dim: 2 },
        project: (vector: Float32Array) => vector,
        search,
        searchNamed,
        matchName,
        countNamed: () => 1,
    } as unknown as EmbeddingIndex;
    const embed = vi.fn(async () => new Float32Array(2));
    const preview = await previewFrame(
        { width: 100, height: 140, data: new Uint8ClampedArray(100 * 140 * 4) },
        index,
        { embed, model } as unknown as Embedder,
        0,
        "en",
        [],
        0,
        undefined,
        tuning,
    );
    return { preview, search, searchNamed, matchName, embed };
}

beforeEach(() => vi.stubGlobal("navigator", { userAgent: "Android AppleWebKit/537.36 Chrome/130" }));
const WELL_PRESENTED = { ...detection.quality };

afterEach(() => {
    vi.unstubAllGlobals();
    vi.clearAllMocks();
    detection.options = [];
    detection.quality = { ...WELL_PRESENTED };
});

describe("live pipeline tuning", () => {
    it("verifies only the fuzzy name's printings by default with DINOv2", async () => {
        const { preview, search, matchName } = await frame();
        expect(matchName).toHaveBeenCalledWith("Windau", { fuzzy: true, maxEdits: 0 });
        expect(search).not.toHaveBeenCalled();
        expect(preview.candidates.map((entry) => entry.printing.id)).toEqual(["findar-a"]);
        expect(preview.readout.ocr).toMatchObject({ resolved: "findar", kind: "fuzzy", distance: 2 });
        expect(preview.readout.path).toBe("name");
    });

    it("also runs the picture search on a fuzzy name, verifying both lists without duplicates", async () => {
        const tuning = sanitizeTuning({ ocr: { sightOnFuzzy: true } });
        const { preview, search, embed } = await frame(tuning);
        expect(embed).toHaveBeenCalledOnce();
        expect(search).toHaveBeenCalledWith(expect.any(Float32Array), 6);
        expect(preview.candidates.map((entry) => entry.printing.id)).toEqual(["findar-a", "plst"]);
        expect(preview.named).toBe(true);
        expect(preview.readout.path).toBe("name+sight");
    });

    it("leaves an exact name to its own printings even with the picture search on fuzzy names", async () => {
        const tuning = sanitizeTuning({ ocr: { sightOnFuzzy: true } });
        const { search } = await frame(tuning, { name: "findar", kind: "exact", distance: 0 });
        expect(search).not.toHaveBeenCalled();
    });

    it("hands the fuzzy switch and edit limit to name matching", async () => {
        const { matchName } = await frame(sanitizeTuning({ ocr: { fuzzy: false, maxEdits: 1 } }));
        expect(matchName).toHaveBeenCalledWith("Windau", { fuzzy: false, maxEdits: 1 });
    });

    it("skips reading altogether with OCR switched off", async () => {
        const { preview, search, matchName } = await frame(sanitizeTuning({ ocr: { mode: "off" } }));
        expect(loadReader).not.toHaveBeenCalled();
        expect(matchName).not.toHaveBeenCalled();
        expect(search).toHaveBeenCalledWith(expect.any(Float32Array), 6);
        expect(preview.ocrModel).toBe("disabled");
        expect(preview.readout.ocr.skipped).toContain("Debug");
    });

    it("searches as wide a shortlist as the tuning asks for", async () => {
        const { search } = await frame(sanitizeTuning({ ocr: { mode: "off" }, verification: { shortlist: 12 } }));
        expect(search).toHaveBeenCalledWith(expect.any(Float32Array), 12);
    });

    it("never loads the reader with dhv-embed by default and searches by picture", async () => {
        const { preview, search, matchName } = await frame(DEFAULT_SCANNER_TUNING, undefined, "dhv-embed");
        expect(loadReader).not.toHaveBeenCalled();
        expect(matchName).not.toHaveBeenCalled();
        expect(search).toHaveBeenCalledWith(expect.any(Float32Array), 6);
        expect(preview.ocrModel).toBe("disabled");
        expect(preview.readout.ocr.skipped).toContain("Modell");
        expect(preview.readout.path).toBe("sight");
    });

    it("loads the reader with dhv-embed once an Admin switches reading on", async () => {
        const { preview } = await frame(sanitizeTuning({ ocr: { mode: "on" } }), undefined, "dhv-embed");
        expect(loadReader).toHaveBeenCalledWith("en");
        expect(preview.readout.path).toBe("name");
    });

    it("reads with DINOv2 by default", async () => {
        await frame();
        expect(loadReader).toHaveBeenCalledWith("en");
    });

    it("recognises a dark, moving card by default and hands on what was wrong as hints", async () => {
        detection.quality = { ...WELL_PRESENTED, exposure: { mean: 20, clipped: 0 } };
        const { preview, embed } = await frame(DEFAULT_SCANNER_TUNING, undefined, "dhv-embed");
        expect(preview.attempted).toBe(true);
        expect(embed).toHaveBeenCalledOnce();
        expect(preview.shortcomings).toEqual([]);
        expect(preview.hints).toEqual(["dark"]);
        expect(preview.candidates.length).toBeGreaterThan(0);
    });

    it("refuses that card once an Admin switches the check back to refusing", async () => {
        detection.quality = { ...WELL_PRESENTED, exposure: { mean: 20, clipped: 0 } };
        const { preview, embed } = await frame(sanitizeTuning({ gate: { dark: "refuse" } }), undefined, "dhv-embed");
        expect(preview.attempted).toBe(false);
        expect(embed).not.toHaveBeenCalled();
        expect(preview.shortcomings).toEqual(["dark"]);
    });

    it("refuses a card below a fifth of the guide and takes one above it", async () => {
        detection.quality = { ...WELL_PRESENTED, areaFraction: 0.17 };
        expect((await frame(DEFAULT_SCANNER_TUNING, undefined, "dhv-embed")).preview.shortcomings).toEqual(["closer"]);
        detection.quality = { ...WELL_PRESENTED, areaFraction: 0.25 };
        expect((await frame(DEFAULT_SCANNER_TUNING, undefined, "dhv-embed")).preview.attempted).toBe(true);
    });

    it("hands the detection settings to the detector and reports which pass found the card", async () => {
        const { preview } = await frame(
            sanitizeTuning({ detection: { workingSize: 300, frameSpanFraction: 0.99, quickPass: false } }),
        );
        expect(detection.options[0]).toMatchObject({ workingSize: 300, frameSpanFraction: 0.99, quickPass: false });
        expect(preview.readout.detection.pass).toBe("thorough");
        await frame();
        expect(detection.options[1]).toMatchObject({
            maxCards: 1,
            workingSize: 420,
            frameSpanFraction: 0.95,
            quickPass: true,
        });
    });

    it("records each gate check with its value and limit", async () => {
        const { preview } = await frame();
        expect(preview.readout.gate?.checks.map((check) => check.measure)).toEqual([
            "area",
            "symmetry",
            "aspect",
            "clipped",
            "mean",
            "motion",
            "sharpness",
        ]);
    });

    it("widens the searched region with the guide margin", () => {
        const shipped = guideRegion(1280, 720, 0.75);
        expect(guideRegion(1280, 720, 0.75, DEFAULT_SCANNER_TUNING.detection)).toEqual(shipped);
        const wider = guideRegion(1280, 720, 0.75, { guideHeight: 0.62, guideMargin: 1.3 });
        expect(wider.width).toBeGreaterThan(shipped.width);
    });
});
