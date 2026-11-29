//! Every threshold and switch of the live scanner, in one object an Admin can change on the phone.
//!
//! The defaults are the shipped behaviour, the one every player scans with. The main thread holds
//! the object, stores what differs from the defaults per device, and hands it to the worker with
//! every frame, so a change applies from the next frame on without a reload.
//!
//! Nothing here imports the image pipeline, so the main thread can read and store a tuning without
//! loading OpenCV or the model.
import { EMBEDDING_MODELS } from "./embedding-models";
import type { EmbeddingModel } from "./embedding-models";

/** What the agreement window counts as the same answer. */
export type AgreementKey = "printing" | "name";

/**
 * What one frame gate check does with a card that fails it.
 *
 * `refuse` stops the frame before the model runs, `hint` lets it through and only offers the
 * matching advice once a card has gone unrecognised for {@link DisplayTuning.hintDelayMs}, `off`
 * does not measure at all.
 */
export type GateMode = "off" | "hint" | "refuse";

/** Whether the live scanner reads the card's title; `auto` follows the embedding model's `readsTitle`. */
export type OcrMode = "auto" | "on" | "off";

/** Limits the frame gate holds a detected card to before the expensive half runs. */
export type GateTuning = {
    /** A card that covers too little of the guide ("move closer") */
    closer: GateMode;
    /**
     * Share of the guide region the card must cover.
     *
     * 0.2: on the phone tests the detector's false outlines covered 0.02 to 0.17 of the guide and
     * real cards 0.38 to 0.54.
     */
    minArea: number;
    /** A card seen at a slant ("hold straight") */
    tilted: GateMode;
    /** How equal opposite sides must be, 0–1 */
    minSymmetry: number;
    /** How close the proportions must be to a card's, 0–1 */
    minAspect: number;
    /** A card in a reflection */
    glare: GateMode;
    /** Share of pixels allowed at full white */
    maxClipped: number;
    /** A card in too little light */
    dark: GateMode;
    /** Mean luminance floor, 0–255 */
    minMean: number;
    /** A card that moved since the last frame ("hold still") */
    moving: GateMode;
    /** Movement per frame, as a share of card height; measured with `pnpm run scan:quality` */
    maxMotion: number;
    /**
     * Whether movement is scaled to {@link GateTuning.motionReferenceMs} of elapsed time.
     *
     * The limit assumes a frame every 200 ms. A phone that takes a second per frame measures five
     * times the movement for the same steady hand; scaled, it is judged per 200 ms. Only ever
     * relaxes: a frame that came faster than the reference is judged as measured.
     */
    motionPerTime: boolean;
    /** The frame interval {@link GateTuning.maxMotion} was measured at, in ms */
    motionReferenceMs: number;
    /** An unsharp card */
    blurred: GateMode;
    /** Absolute sharpness floor (Laplacian variance); the real check is relative to the recent peak */
    minSharpness: number;
    /** Share of the recent sharpness peak a frame must reach */
    relativeSharpness: number;
    /** Frames without a card before it counts as gone */
    absentFrames: number;
    /** Movement per frame that means a different card */
    newPresentationMotion: number;
    /** How much of the sharpness peak survives each frame */
    peakDecay: number;
};

/** How the card is found in the guide. */
export type DetectionTuning = {
    /**
     * Long side the guide region is reduced to before edges are looked for.
     *
     * Over the 24 labelled playmat photos the leading candidate was right 17 times at 420 against
     * 13 at 720, at 333 ms a frame against 460: a coarser edge map has less of the mat's printed
     * pattern in it. 300 scored the same and ran quicker still; 420 is the middle, for cards that
     * do not fill the guide.
     */
    workingSize: number;
    /**
     * Share of the frame's height the drawn guide covers.
     *
     * Detection only looks inside the guide, which removes the backgrounds a patterned playmat
     * would otherwise put in the picture.
     */
    guideHeight: number;
    /**
     * Slack around the guide that is searched.
     *
     * Not 1: detection drops any quad spanning {@link DetectionTuning.frameSpanFraction} of the
     * searched area in both directions, so a region cut exactly to the guide would disqualify the
     * card sitting in it. At 1.12 the card spans 89%. At 1.25 the searched area covered nearly the
     * whole picture while the drawn frame covered a third of it.
     */
    guideMargin: number;
    /** Share of the searched area a quad may span in both directions before it is taken for the image border */
    frameSpanFraction: number;
    /** Whether the cheap contour pass runs before the thorough one */
    quickPass: boolean;
};

/** How the card's name is read and matched to the catalogue. */
export type OcrTuning = {
    /**
     * Whether the title is read at all; off, every frame goes to the picture search.
     *
     * Off, the reader and its models are never downloaded; on with a model that does not read by
     * default, they load with the first frame that tries.
     */
    mode: OcrMode;
    /** How long a frame waits for a reading, in ms */
    budgetMs: number;
    /**
     * Frames the guessed script may fail before automatic language detection tries the next one.
     *
     * At a frame every 200 ms this is about a second: long enough that a blurred Latin card does
     * not start a Japanese download, short enough to reach a genuine Japanese card in seconds.
     */
    scriptPatience: number;
    /** Whether a reading may match a name by edit distance rather than as text */
    fuzzy: boolean;
    /** Most edits a fuzzy match may need; 0 keeps the length rule (2, or a quarter of the letters) */
    maxEdits: number;
    /** Whether a fuzzy name also runs the picture search, so verification sees both lists */
    sightOnFuzzy: boolean;
};

/** How often a candidate must recur before verification runs. */
export type AgreementTuning = {
    /**
     * How many recent frames with a card are counted.
     *
     * Not consecutive frames: the crop variants are spread across frames and two in a row are
     * meant to disagree. A real card makes the same answer recur among the last few frames, with
     * the variants that do not suit it falling in between. Because the variant cycle has period
     * two, every variant agrees with itself inside a window of four, so agreement also requires
     * being the best-scoring candidate in the window.
     */
    window: number;
    /**
     * How many frames of the window must lead with the candidate before verification runs.
     *
     * 1: verification decides anyway. On the phone tests right answers had 46 to 67 inliers and the
     * best wrong candidate 9 or fewer against the 22 an answer needs, while waiting for a second
     * agreeing frame made a card take 3 seconds or more.
     */
    hits: number;
    /** Whether frames agree on the exact printing or on the card name, leaving the printing to verification */
    key: AgreementKey;
};

/** How candidates are verified by local features. */
export type VerificationTuning = {
    /** How many printings the picture search hands to verification; fewer than the bench uses, on purpose */
    shortlist: number;
    /** Printings of a read name handed to verification when the model ranks them */
    namedCandidates: number;
    /**
     * Printings a name may have and all go to verification without the model ranking them.
     *
     * 42% of the catalogue's names have exactly one printing and 94% have eight or fewer, and
     * verification decides among a handful by matching features. Past that the tail is long (one
     * name has 898 printings), and those are the frames where a model run earns its time.
     */
    namedWithoutModel: number;
    /** Fewest inliers an answer needs; correct answers measured at 30 and above, wrong ones at 14 and below */
    minAcceptInliers: number;
    /** Below this, a tie is not worth resolving because neither candidate convinces */
    minTieInliers: number;
    /** Share of the best inlier count within which candidates count as tied */
    tieRatio: number;
    /** Whether reference images are fetched as soon as a frame has candidates, not only when it is verified */
    prefetch: boolean;
};

/** How a recognised card becomes a collection entry. */
export type CaptureTuning = {
    /** Completed frames without the card before the same card counts as a new copy */
    absentFrames: number;
};

/** What the viewfinder shows. */
export type DisplayTuning = {
    /** How long advice stays up once shown, in ms */
    hintDwellMs: number;
    /** Frames in a row that must agree before one complaint replaces another */
    hintConfirmations: number;
    /** How long a card must go unrecognised before a check in `hint` mode shows its advice, in ms */
    hintDelayMs: number;
    /** Whether a forming answer ("looks like …") is shown instead of the advice */
    previewWins: boolean;
    /** Whether the card outline is taken down once its frame is old */
    hideStaleQuad: boolean;
    /** Age at which the outline counts as old, in ms */
    staleQuadMs: number;
    /** Whether the latest frame's readout is shown over the camera picture */
    readout: boolean;
};

/** How long the live scanner waits between recognition steps. */
export type PacingTuning = {
    /** Pause while a card in the guide is still unrecognised on a fast backend, in ms; 0 waits for the next camera frame */
    searchingMs: number;
    /** Shortest pause otherwise (empty guide, recognised card, WebKit or WASM), in ms */
    idleMs: number;
};

/** The live scanner's whole configuration. */
export type ScannerTuning = {
    gate: GateTuning;
    detection: DetectionTuning;
    ocr: OcrTuning;
    agreement: AgreementTuning;
    verification: VerificationTuning;
    capture: CaptureTuning;
    display: DisplayTuning;
    pacing: PacingTuning;
};

/** One group of {@link ScannerTuning}. */
export type TuningGroup = keyof ScannerTuning;

/** One setting's name within a group. */
export type TuningKey<G extends TuningGroup> = keyof ScannerTuning[G] & string;

/** The shipped behaviour. Frozen, so no caller can change the defaults by accident. */
export const DEFAULT_SCANNER_TUNING: Readonly<ScannerTuning> = deepFreeze({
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
    ocr: {
        mode: "auto",
        budgetMs: 350,
        scriptPatience: 6,
        fuzzy: true,
        maxEdits: 0,
        sightOnFuzzy: false,
    },
    agreement: {
        window: 4,
        hits: 1,
        key: "printing",
    },
    verification: {
        shortlist: 6,
        namedCandidates: 6,
        namedWithoutModel: 8,
        minAcceptInliers: 22,
        minTieInliers: 40,
        tieRatio: 0.95,
        prefetch: true,
    },
    capture: {
        absentFrames: 2,
    },
    display: {
        hintDwellMs: 1200,
        hintConfirmations: 2,
        hintDelayMs: 3000,
        previewWins: false,
        hideStaleQuad: false,
        staleQuadMs: 700,
        readout: false,
    },
    pacing: {
        searchingMs: 0,
        idleMs: 250,
    },
});

/** What values one setting accepts. */
export type SettingSpec =
    | { kind: "boolean" }
    | {
          kind: "number";
          min: number;
          max: number;
          /** Input granularity; a step of 1 or more makes the setting an integer */
          step: number;
      }
    | { kind: "choice"; options: readonly string[] };

const flag = { kind: "boolean" } as const;
const gateMode = { kind: "choice", options: ["off", "hint", "refuse"] } as const satisfies SettingSpec;
const range = (min: number, max: number, step: number): SettingSpec => ({ kind: "number", min, max, step });

/**
 * What every setting accepts.
 *
 * The shortlist floors are the defaults: the debug mode may widen what verification sees, never
 * narrow it below what ships.
 */
export const TUNING_SPEC: { [G in TuningGroup]: Record<TuningKey<G>, SettingSpec> } = {
    gate: {
        closer: gateMode,
        minArea: range(0, 1, 0.01),
        tilted: gateMode,
        minSymmetry: range(0, 1, 0.01),
        minAspect: range(0, 1, 0.01),
        glare: gateMode,
        maxClipped: range(0, 1, 0.01),
        dark: gateMode,
        minMean: range(0, 255, 1),
        moving: gateMode,
        maxMotion: range(0, 1, 0.001),
        motionPerTime: flag,
        motionReferenceMs: range(50, 5000, 10),
        blurred: gateMode,
        minSharpness: range(0, 2000, 1),
        relativeSharpness: range(0, 1, 0.05),
        absentFrames: range(1, 20, 1),
        newPresentationMotion: range(0.01, 5, 0.01),
        peakDecay: range(0, 1, 0.05),
    },
    detection: {
        workingSize: range(200, 1280, 10),
        guideHeight: range(0.3, 1, 0.01),
        guideMargin: range(1, 2, 0.01),
        frameSpanFraction: range(0.5, 1, 0.005),
        quickPass: flag,
    },
    ocr: {
        mode: { kind: "choice", options: ["auto", "on", "off"] },
        budgetMs: range(50, 3000, 10),
        scriptPatience: range(1, 50, 1),
        fuzzy: flag,
        maxEdits: range(0, 10, 1),
        sightOnFuzzy: flag,
    },
    agreement: {
        window: range(1, 12, 1),
        hits: range(1, 12, 1),
        key: { kind: "choice", options: ["printing", "name"] },
    },
    verification: {
        shortlist: range(6, 30, 1),
        namedCandidates: range(6, 30, 1),
        namedWithoutModel: range(8, 40, 1),
        minAcceptInliers: range(5, 200, 1),
        minTieInliers: range(5, 400, 1),
        tieRatio: range(0.5, 1, 0.01),
        prefetch: flag,
    },
    capture: {
        absentFrames: range(1, 20, 1),
    },
    display: {
        hintDwellMs: range(0, 5000, 50),
        hintConfirmations: range(1, 10, 1),
        hintDelayMs: range(0, 30000, 250),
        previewWins: flag,
        hideStaleQuad: flag,
        staleQuadMs: range(100, 5000, 50),
        readout: flag,
    },
    pacing: {
        searchingMs: range(0, 1000, 10),
        idleMs: range(0, 2000, 10),
    },
};

/** The groups in the order the debug panel shows them. */
export const TUNING_GROUPS: readonly TuningGroup[] = [
    "gate",
    "detection",
    "ocr",
    "agreement",
    "verification",
    "capture",
    "display",
    "pacing",
];

/**
 * Freezes an object and everything in it
 *
 * @param value the object
 * @returns the same object, frozen
 */
function deepFreeze<T extends object>(value: T): T {
    for (const inner of Object.values(value)) if (inner && typeof inner === "object") deepFreeze(inner);
    return Object.freeze(value);
}

/**
 * Brings one value into what its setting accepts
 *
 * @param spec what the setting accepts
 * @param value anything, typically read from storage or typed into a field
 * @param fallback what to use when the value is not of the setting's kind
 * @returns a valid value
 */
export function clampSetting<V>(spec: SettingSpec, value: unknown, fallback: V): V {
    if (spec.kind === "boolean") return (typeof value === "boolean" ? value : fallback) as V;
    if (spec.kind === "choice")
        return (typeof value === "string" && spec.options.includes(value) ? value : fallback) as V;
    if (typeof value !== "number" || !Number.isFinite(value)) return fallback;
    const clamped = Math.min(spec.max, Math.max(spec.min, value));
    return (spec.step >= 1 ? Math.round(clamped) : clamped) as V;
}

/**
 * Reads a tuning from anything, keeping each valid setting and defaulting the rest.
 *
 * Unknown groups and settings are dropped, so a setting that was renamed or removed does not
 * linger in storage as a value nothing reads.
 *
 * @param raw a stored or transferred tuning, possibly partial, possibly from an older build
 * @returns a complete, valid tuning
 */
export function sanitizeTuning(raw: unknown): ScannerTuning {
    const source = (raw && typeof raw === "object" ? raw : {}) as Record<string, Record<string, unknown> | undefined>;
    const result = {} as Record<TuningGroup, Record<string, unknown>>;
    for (const group of TUNING_GROUPS) {
        const defaults = DEFAULT_SCANNER_TUNING[group] as Record<string, unknown>;
        const given = source[group] && typeof source[group] === "object" ? source[group] : {};
        const spec = TUNING_SPEC[group] as Record<string, SettingSpec>;
        result[group] = {};
        for (const key of Object.keys(defaults)) {
            result[group][key] = key in given ? clampSetting(spec[key], given[key], defaults[key]) : defaults[key];
        }
    }
    return result as unknown as ScannerTuning;
}

/** One setting, named by its group and key. */
export type SettingPath = { [G in TuningGroup]: { group: G; key: TuningKey<G> } }[TuningGroup];

/**
 * Lists the settings that differ from the defaults
 *
 * @param tuning the tuning to compare
 * @returns the changed settings, in panel order
 */
export function changedSettings(tuning: ScannerTuning): SettingPath[] {
    const changed: SettingPath[] = [];
    for (const group of TUNING_GROUPS) {
        const defaults = DEFAULT_SCANNER_TUNING[group] as Record<string, unknown>;
        const current = tuning[group] as Record<string, unknown>;
        for (const key of Object.keys(defaults)) {
            if (current[key] !== defaults[key]) changed.push({ group, key } as SettingPath);
        }
    }
    return changed;
}

/**
 * The settings that differ from the defaults, as a nested object
 *
 * @param tuning the tuning to compare
 * @returns only the changed settings, grouped; empty when nothing differs
 */
export function tuningOverrides(tuning: ScannerTuning): Partial<Record<TuningGroup, Record<string, unknown>>> {
    const overrides: Partial<Record<TuningGroup, Record<string, unknown>>> = {};
    for (const { group, key } of changedSettings(tuning)) {
        (overrides[group] ??= {})[key] = (tuning[group] as Record<string, unknown>)[key];
    }
    return overrides;
}

/**
 * What a setting accepts
 *
 * @param path the setting
 * @returns its spec
 */
export function settingSpec(path: SettingPath): SettingSpec {
    return (TUNING_SPEC[path.group] as Record<string, SettingSpec>)[path.key];
}

/**
 * A setting's current value
 *
 * @param tuning the tuning to read
 * @param path the setting
 * @returns its value
 */
export function settingValue(tuning: ScannerTuning, path: SettingPath): unknown {
    return (tuning[path.group] as Record<string, unknown>)[path.key];
}

/**
 * A setting's shipped value
 *
 * @param path the setting
 * @returns its default
 */
export function settingDefault(path: SettingPath): unknown {
    return settingValue(DEFAULT_SCANNER_TUNING, path);
}

/**
 * Changes one setting, returning a new tuning
 *
 * @param tuning the current tuning
 * @param path the setting
 * @param value the new value, brought into what the setting accepts
 * @returns the changed copy
 */
export function withSetting(tuning: ScannerTuning, path: SettingPath, value: unknown): ScannerTuning {
    const next = clampSetting(settingSpec(path), value, settingDefault(path));
    return { ...tuning, [path.group]: { ...tuning[path.group], [path.key]: next } };
}

/**
 * Where this device's tuning is kept, as overrides of the defaults.
 *
 * The version moves whenever the defaults change underneath stored overrides. v1 held overrides
 * of the defaults before dhv-embed, when every gate check refused and two frames had to agree; an
 * override such as "hits 1" or "moving off" meant something else against the new defaults, and the
 * gate switches changed type, so v1 is dropped rather than read and an Admin starts from the new
 * defaults.
 */
export const TUNING_KEY = "scanner.debug-tuning.v2";

/** Where earlier builds kept the tuning, removed on the next load. */
const STALE_TUNING_KEYS = ["scanner.debug-tuning.v1"];

/**
 * Reads this device's tuning.
 *
 * Only the overrides are stored, so a setting nobody touched follows the shipped default even when
 * that default changes in a later build.
 *
 * @returns the stored tuning, the defaults when none is stored or storage is unavailable
 */
export function loadScannerTuning(): ScannerTuning {
    try {
        for (const stale of STALE_TUNING_KEYS) localStorage.removeItem(stale);
        const stored = localStorage.getItem(TUNING_KEY);
        return sanitizeTuning(stored ? JSON.parse(stored) : {});
    } catch {
        return sanitizeTuning({});
    }
}

/**
 * Stores this device's tuning, or removes it when nothing differs from the defaults
 *
 * @param tuning the tuning to keep
 */
export function saveScannerTuning(tuning: ScannerTuning): void {
    try {
        const overrides = tuningOverrides(tuning);
        if (Object.keys(overrides).length === 0) localStorage.removeItem(TUNING_KEY);
        else localStorage.setItem(TUNING_KEY, JSON.stringify(overrides));
    } catch {
        return;
    }
}

/**
 * Whether a live frame reads the card's title
 *
 * @param ocr the reading settings
 * @param model the embedding model in use, unknown when the embedder does not say
 * @returns whether to read
 */
export function readsTitle(ocr: OcrTuning, model: EmbeddingModel | undefined): boolean {
    if (ocr.mode === "auto") return model !== undefined && EMBEDDING_MODELS[model].readsTitle;
    return ocr.mode === "on";
}
