//! What one live frame did, stage by stage, for the Admin debug readout.
//!
//! Plain data, so it crosses from the worker to the main thread and into a saved frame's JSON
//! as it is.
import type { NameMatchKind } from "./embedding-index";
import type { GateCheck } from "./frame-gate";
import type { FrameTimings } from "./live-pipeline";

/** One attempt at reading the title. */
export type NameReading = {
    /** Trim of the crop the reading was taken from */
    inset: number;
    /** The raw text */
    text: string;
    /** The catalogue name it matched, empty when none */
    name: string;
    kind: NameMatchKind;
    /** Edits a fuzzy match needed */
    distance: number;
};

/** What the cheap half of the chain did with a frame. */
export type PreviewReadout = {
    detection: {
        /** Which detection pass found the card, `none` when neither did */
        pass: "quick" | "thorough" | "none";
        areaFraction: number;
    };
    /** The gate's measurements, null when there was no card to judge */
    gate: { checks: GateCheck[]; rawMotion: number; elapsed: number } | null;
    ocr: {
        readings: NameReading[];
        /** The name the frame went on with, empty when none */
        resolved: string;
        kind: NameMatchKind;
        distance: number;
        /** Whether the name came from a reading that finished after its budget */
        late: boolean;
        /** Why no reading was attempted, empty when one was */
        skipped: string;
    };
    /** Where the candidates came from */
    path: "name" | "sight" | "name+sight" | "none";
};

/** The leading candidates after local-feature verification. */
export type VerificationReadout = {
    candidates: { name: string; set: string; collectorNumber: string; inliers: number }[];
    /** The printing pixel comparison picked among tied candidates, as `set/number`, null when none was needed */
    preferred: string | null;
    /** How many of the candidates had a reference image */
    references: number;
};

/** The agreement window after this frame. */
export type AgreementReadout = {
    /** What this frame voted for, null when it did not vote */
    key: string | null;
    entries: { key: string; score: number; named: boolean }[];
    agreed: boolean;
    hits: number;
    window: number;
};

/** Everything one frame did, for the debug log. */
export type FrameReadout = PreviewReadout & {
    /** Counts every live frame of this worker, so a saved frame can be matched to its readout */
    sequence: number;
    /** How far the frame got */
    stage: "no-card" | "refused" | "candidates" | "verified";
    agreement: AgreementReadout | null;
    verification: VerificationReadout | null;
    /** The decision, `recognised`, `weak-match` or `no-card`, empty when verification did not run */
    outcome: string;
    /** The leading candidate, as `name set/number` */
    leader: string;
    timings: FrameTimings;
    milliseconds: number;
};

/**
 * A measurement as short as it can be and still be read
 *
 * @param value the number
 * @returns two significant digits, whole numbers from 100 up
 */
export function formatMeasure(value: number): string {
    if (!Number.isFinite(value)) return value > 0 ? "inf" : "-inf";
    if (Math.abs(value) >= 100) return value.toFixed(0);
    return String(Number(value.toPrecision(2)));
}

/**
 * One gate check as a comparison, e.g. `motion 0.028 > 0.012`
 *
 * @param check the check
 * @returns the comparison, with the operator that held
 */
export function describeCheck(check: GateCheck): string {
    const operator = check.bound === "max" ? (check.failed ? ">" : "<=") : check.failed ? "<" : ">=";
    return `${check.measure} ${formatMeasure(check.value)} ${operator} ${formatMeasure(check.limit)}`;
}

/**
 * The frame's readout in one line, for the overlay on the camera picture
 *
 * @param readout the frame
 * @returns e.g. `#12 refused motion 0.028 > 0.012 · 410 ms`
 */
export function readoutSummary(readout: FrameReadout): string {
    const parts = [`#${readout.sequence}`];
    if (readout.stage === "no-card") {
        parts.push(`no card (${readout.detection.pass})`);
    } else if (readout.stage === "refused") {
        const failed = readout.gate?.checks.filter((check) => check.failed && check.refuses) ?? [];
        parts.push(`refused ${failed.map(describeCheck).join(", ")}`);
    } else {
        parts.push(`${readout.path} ${readout.leader}`.trim());
        if (readout.ocr.kind !== "none") {
            const distance = readout.ocr.kind === "fuzzy" ? ` ${readout.ocr.distance}` : "";
            parts.push(`${readout.ocr.kind}${distance} "${readout.ocr.resolved}"`);
        }
        if (readout.agreement) {
            const hits = readout.agreement.entries.filter((entry) => entry.key === readout.agreement?.key).length;
            parts.push(`agree ${hits}/${readout.agreement.hits}`);
        }
        if (readout.verification) {
            const best = readout.verification.candidates[0];
            parts.push(`${readout.outcome} ${best ? best.inliers : 0}`);
        }
    }
    parts.push(`${readout.milliseconds.toFixed(0)} ms`);
    return parts.join(" · ");
}
