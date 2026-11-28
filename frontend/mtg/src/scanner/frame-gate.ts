//! Decides whether a detected card is fit to recognise, before the expensive half runs.
import type { CardQuad } from "./card-detect";
import type { FrameQuality } from "./image-quality";
import { DEFAULT_SCANNER_TUNING } from "./scanner-tuning";
import type { GateMode, GateTuning } from "./scanner-tuning";

/** What can be wrong with how a card is presented, in the order worth fixing. */
export type Shortcoming = "closer" | "tilted" | "glare" | "dark" | "moving" | "blurred";

/** Limits a frame must clear; measured with `pnpm run scan:quality`. */
export const QUALITY_LIMITS: GateTuning = DEFAULT_SCANNER_TUNING.gate;

/** One measurement the gate compared against its limit. */
export type GateCheck = {
    shortcoming: Shortcoming;
    /** What was measured, for the debug readout */
    measure: "area" | "symmetry" | "aspect" | "clipped" | "mean" | "motion" | "sharpness";
    value: number;
    limit: number;
    /** Whether the limit is a floor (`value < limit` fails) or a ceiling (`value > limit` fails) */
    bound: "min" | "max";
    failed: boolean;
    /** Whether failing this check refuses the frame rather than only noting a hint */
    refuses: boolean;
};

/** Everything the gate decided about one frame. */
export type GateVerdict = {
    /** What refuses the frame, worst first; empty when the frame is fit to recognise */
    shortcomings: Shortcoming[];
    /** What is wrong without refusing the frame, worst first, for advice once recognition struggles */
    hints: Shortcoming[];
    /** Every check that ran, in order */
    checks: GateCheck[];
    /** Movement as measured, before any scaling to elapsed time */
    rawMotion: number;
    /** Time since the previous frame with a card, in ms; 0 when unknown */
    elapsed: number;
};

/**
 * Judges a frame against the limits, keeping every measurement.
 *
 * @param quality what was measured
 * @param peak the sharpest this card recently measured, 0 on first sight
 * @param limits the gate's limits and switches
 * @param elapsed ms since the previous frame with a card, 0 when unknown
 * @returns the verdict
 */
export function assessFrame(quality: FrameQuality, peak = 0, limits = QUALITY_LIMITS, elapsed = 0): GateVerdict {
    const checks: GateCheck[] = [];
    const runs = (mode: GateMode): boolean => mode !== "off";
    const check = (
        shortcoming: Shortcoming,
        measure: GateCheck["measure"],
        value: number,
        limit: number,
        bound: GateCheck["bound"],
    ): boolean => {
        const failed = bound === "min" ? value < limit : value > limit;
        checks.push({ shortcoming, measure, value, limit, bound, failed, refuses: limits[shortcoming] === "refuse" });
        return failed;
    };

    if (runs(limits.closer)) check("closer", "area", quality.areaFraction, limits.minArea, "min");
    if (runs(limits.tilted)) {
        check("tilted", "symmetry", quality.symmetry, limits.minSymmetry, "min");
        check("tilted", "aspect", quality.aspect, limits.minAspect, "min");
    }
    if (runs(limits.glare)) check("glare", "clipped", quality.exposure.clipped, limits.maxClipped, "max");
    if (runs(limits.dark)) check("dark", "mean", quality.exposure.mean, limits.minMean, "min");

    const scaled =
        limits.motionPerTime && elapsed > 0 && Number.isFinite(quality.motion)
            ? quality.motion * Math.min(1, limits.motionReferenceMs / elapsed)
            : quality.motion;
    const moving =
        runs(limits.moving) && Number.isFinite(scaled) && check("moving", "motion", scaled, limits.maxMotion, "max");
    if (runs(limits.blurred) && !moving) {
        check(
            "blurred",
            "sharpness",
            quality.sharpness,
            Math.max(limits.minSharpness, peak * limits.relativeSharpness),
            "min",
        );
    }

    const shortcomings: Shortcoming[] = [];
    const hints: Shortcoming[] = [];
    for (const entry of checks) {
        const list = entry.refuses ? shortcomings : hints;
        if (entry.failed && !list.includes(entry.shortcoming)) list.push(entry.shortcoming);
    }
    return { shortcomings, hints, checks, rawMotion: quality.motion, elapsed };
}

/**
 * Lists what refuses a frame, worst first; empty when it is fit to recognise.
 *
 * Unknown motion (first sight) is not movement, and motion is judged before blur, because holding
 * still fixes both.
 *
 * @param quality
 * @param peak the sharpest this card recently measured, 0 on first sight
 * @param limits
 * @returns
 */
export function shortcomingsOf(quality: FrameQuality, peak = 0, limits = QUALITY_LIMITS): Shortcoming[] {
    return assessFrame(quality, peak, limits).shortcomings;
}

/**
 * Judges frames one at a time, tracking the current card's sharpness peak and last position.
 *
 * @param options the limits used when a call passes none
 * @returns the gate
 */
export function createFrameGate(options: GateTuning = QUALITY_LIMITS) {
    let absent = 0;
    let peak = 0;
    let seen = false;
    let quad: CardQuad | null = null;
    let seenAt = 0;

    const judge = (quality: FrameQuality, found: CardQuad, now = 0, limits = options): GateVerdict => {
        absent = 0;
        const jumped = Number.isFinite(quality.motion) && quality.motion > limits.newPresentationMotion;
        if (!seen || jumped) peak = 0;
        const elapsed = quad && now > 0 && seenAt > 0 ? now - seenAt : 0;
        seen = true;
        quad = found;
        seenAt = now;
        const verdict = assessFrame(quality, peak, limits, elapsed);
        peak = Math.max(quality.sharpness, peak * limits.peakDecay);
        return verdict;
    };

    return {
        /** @returns where the card was last seen */
        get previousQuad() {
            return quad;
        },
        /**
         * Judges one frame's detected card, keeping every measurement.
         *
         * A big jump is a new card. Unknown motion, as after a detection blink, is not.
         *
         * @param quality
         * @param found where the card was found
         * @param now when the frame was taken, in ms; enables scaling movement to elapsed time
         * @param limits the limits for this frame
         * @returns the verdict
         */
        judge,
        /**
         * Judges one frame's detected card.
         *
         * @param quality
         * @param found where the card was found
         * @param now when the frame was taken, in ms
         * @param limits the limits for this frame
         * @returns shortcomings, worst first
         */
        observe(quality: FrameQuality, found: CardQuad, now = 0, limits = options): Shortcoming[] {
            return judge(quality, found, now, limits).shortcomings;
        },
        /**
         * Records a frame without a card; a single miss is a detection blink, not the card leaving.
         *
         * @param limits the limits for this frame
         */
        missed(limits = options) {
            quad = null;
            absent += 1;
            if (absent >= limits.absentFrames) {
                seen = false;
                peak = 0;
            }
        },
        /** Forgets everything. */
        reset() {
            absent = 0;
            peak = 0;
            seen = false;
            quad = null;
            seenAt = 0;
        },
    };
}
