import { afterEach, describe, expect, it, vi } from "vitest";
import { QUALITY_LIMITS } from "./frame-gate";
import { MIN_ACCEPT_INLIERS } from "./scan-decision";
import { SCAN_HINT_OPTIONS } from "./scan-hint";
import {
    changedSettings,
    DEFAULT_SCANNER_TUNING,
    loadScannerTuning,
    sanitizeTuning,
    saveScannerTuning,
    TUNING_KEY,
    TUNING_SPEC,
    tuningOverrides,
    withSetting,
} from "./scanner-tuning";

/**
 * A localStorage stand-in backed by a map
 *
 * @returns the storage and the map behind it
 */
function memoryStorage() {
    const values = new Map<string, string>();
    const storage = {
        getItem: (key: string) => values.get(key) ?? null,
        setItem: (key: string, value: string) => void values.set(key, value),
        removeItem: (key: string) => void values.delete(key),
    };
    vi.stubGlobal("localStorage", storage);
    return values;
}

afterEach(() => vi.unstubAllGlobals());

describe("scanner tuning defaults", () => {
    it("are exactly the production defaults", () => {
        expect(DEFAULT_SCANNER_TUNING).toEqual({
            gate: {
                closer: "refuse",
                minArea: 0.2,
                tilted: "hint",
                minSymmetry: 0.7,
                minAspect: 0.7,
                glare: "hint",
                maxClipped: 0.06,
                dark: "hint",
                minMean: 45,
                moving: "hint",
                maxMotion: 0.012,
                motionPerTime: false,
                motionReferenceMs: 200,
                blurred: "hint",
                minSharpness: 40,
                relativeSharpness: 0.6,
                absentFrames: 2,
                newPresentationMotion: 0.25,
                peakDecay: 0.85,
            },
            detection: {
                workingSize: 420,
                guideHeight: 0.62,
                guideMargin: 1.12,
                frameSpanFraction: 0.95,
                quickPass: true,
            },
            ocr: { mode: "off", budgetMs: 350, scriptPatience: 6, fuzzy: true, maxEdits: 0, sightOnFuzzy: false },
            agreement: { window: 4, hits: 1, key: "printing" },
            verification: {
                shortlist: 6,
                namedCandidates: 6,
                namedWithoutModel: 8,
                minAcceptInliers: 22,
                minTieInliers: 40,
                tieRatio: 0.95,
                prefetch: true,
            },
            capture: { absentFrames: 2 },
            display: {
                hintDwellMs: 1200,
                hintConfirmations: 2,
                hintDelayMs: 3000,
                previewWins: false,
                hideStaleQuad: false,
                staleQuadMs: 700,
                readout: false,
            },
            pacing: { searchingMs: 0, idleMs: 250 },
        });
    });

    it("are what the modules that used to own the constants still export", () => {
        expect(QUALITY_LIMITS).toBe(DEFAULT_SCANNER_TUNING.gate);
        expect(SCAN_HINT_OPTIONS).toEqual({ dwell: 1200, confirmations: 2 });
        expect(MIN_ACCEPT_INLIERS).toBe(22);
    });

    it("cannot be changed by a caller", () => {
        expect(Object.isFrozen(DEFAULT_SCANNER_TUNING.gate)).toBe(true);
    });

    it("lie within what each setting accepts", () => {
        expect(sanitizeTuning(DEFAULT_SCANNER_TUNING)).toEqual(DEFAULT_SCANNER_TUNING);
        expect(changedSettings(sanitizeTuning({}))).toEqual([]);
    });

    it("are the floor of every shortlist, so debug mode never narrows what verification sees", () => {
        for (const key of ["shortlist", "namedCandidates", "namedWithoutModel"] as const) {
            const spec = TUNING_SPEC.verification[key];
            expect(spec.kind === "number" && spec.min).toBe(DEFAULT_SCANNER_TUNING.verification[key]);
        }
        expect(sanitizeTuning({ verification: { shortlist: 2 } }).verification.shortlist).toBe(6);
    });
});

describe("scanner tuning values", () => {
    it("keeps valid settings and defaults the rest", () => {
        const tuning = sanitizeTuning({
            gate: { maxMotion: 0.03, moving: "yes", glare: "refuse", unknown: 1 },
            agreement: { key: "name", hits: 2.6 },
            display: { staleQuadMs: Number.NaN },
            stray: { value: 1 },
        });
        expect(tuning.gate.maxMotion).toBe(0.03);
        expect(tuning.gate.moving).toBe("hint");
        expect(tuning.gate.glare).toBe("refuse");
        expect(tuning.agreement).toEqual({ window: 4, hits: 3, key: "name" });
        expect(tuning.display.staleQuadMs).toBe(700);
        expect("unknown" in tuning.gate).toBe(false);
        expect("stray" in tuning).toBe(false);
    });

    it("changes one setting and names what differs", () => {
        const tuning = withSetting(sanitizeTuning({}), { group: "gate", key: "maxMotion" }, 0.05);
        expect(tuning.gate.maxMotion).toBe(0.05);
        expect(changedSettings(tuning)).toEqual([{ group: "gate", key: "maxMotion" }]);
        expect(tuningOverrides(tuning)).toEqual({ gate: { maxMotion: 0.05 } });
        expect(withSetting(tuning, { group: "agreement", key: "key" }, "nonsense").agreement.key).toBe("printing");
    });
});

describe("scanner tuning storage", () => {
    it("round-trips through storage, keeping only what differs", () => {
        const values = memoryStorage();
        const tuning = withSetting(
            withSetting(sanitizeTuning({}), { group: "agreement", key: "key" }, "name"),
            { group: "gate", key: "motionPerTime" },
            true,
        );
        saveScannerTuning(tuning);
        expect(JSON.parse(values.get(TUNING_KEY)!)).toEqual({
            gate: { motionPerTime: true },
            agreement: { key: "name" },
        });
        expect(loadScannerTuning()).toEqual(tuning);
    });

    it("removes the stored tuning once everything is back to default", () => {
        const values = memoryStorage();
        saveScannerTuning(withSetting(sanitizeTuning({}), { group: "ocr", key: "fuzzy" }, false));
        expect(values.has(TUNING_KEY)).toBe(true);
        saveScannerTuning(sanitizeTuning({}));
        expect(values.has(TUNING_KEY)).toBe(false);
    });

    it("drops overrides stored against the defaults before dhv-embed", () => {
        const values = memoryStorage();
        values.set("scanner.debug-tuning.v1", JSON.stringify({ gate: { moving: false }, agreement: { hits: 3 } }));
        expect(TUNING_KEY).toBe("scanner.debug-tuning.v2");
        expect(loadScannerTuning()).toEqual(DEFAULT_SCANNER_TUNING);
        expect(values.has("scanner.debug-tuning.v1")).toBe(false);
    });

    it("keeps an Admin's switch of a check back to refusing", () => {
        const values = memoryStorage();
        saveScannerTuning(withSetting(sanitizeTuning({}), { group: "gate", key: "moving" }, "refuse"));
        expect(JSON.parse(values.get(TUNING_KEY)!)).toEqual({ gate: { moving: "refuse" } });
        expect(loadScannerTuning().gate.moving).toBe("refuse");
    });

    it("falls back to the defaults when storage is unreadable or blocked", () => {
        const values = memoryStorage();
        values.set(TUNING_KEY, "{not json");
        expect(loadScannerTuning()).toEqual(DEFAULT_SCANNER_TUNING);
        vi.stubGlobal("localStorage", {
            getItem: () => {
                throw new Error("blocked");
            },
        });
        expect(loadScannerTuning()).toEqual(DEFAULT_SCANNER_TUNING);
    });
});

describe("title reading", () => {
    it("is off unless an Admin switches it on", () => {
        expect(DEFAULT_SCANNER_TUNING.ocr.mode).toBe("off");
        expect(sanitizeTuning({ ocr: { mode: "on" } }).ocr.mode).toBe("on");
        expect(changedSettings(sanitizeTuning({ ocr: { mode: "on" } }))).toEqual([{ group: "ocr", key: "mode" }]);
    });

    it("reads a stored automatic mode as off", () => {
        expect(sanitizeTuning({ ocr: { mode: "auto" } }).ocr.mode).toBe("off");
        expect(changedSettings(sanitizeTuning({ ocr: { mode: "auto" } }))).toEqual([]);
    });
});
