//! Damps the viewfinder's advice so it does not change faster than a hand can follow.
import type { Shortcoming } from "./frame-gate";
import { DEFAULT_SCANNER_TUNING } from "./scanner-tuning";

/** Tuning for {@link createScanHint}. */
export type ScanHintOptions = {
    /** How long advice stays up once shown, in ms */
    dwell: number;
    /** Frames in a row that must agree before one complaint replaces another */
    confirmations: number;
};

/** The shipped hint timing. */
export const SCAN_HINT_OPTIONS: ScanHintOptions = {
    dwell: DEFAULT_SCANNER_TUNING.display.hintDwellMs,
    confirmations: DEFAULT_SCANNER_TUNING.display.hintConfirmations,
};

/**
 * Turns per-frame complaints into steady advice: the first shows at once, a different one needs
 * two frames in a row, and none is taken down before it has been up for `dwell`.
 *
 * @param options
 * @returns the damper
 */
export function createScanHint(options: ScanHintOptions = SCAN_HINT_OPTIONS) {
    let shown: Shortcoming | null = null;
    let until = 0;
    let candidate: Shortcoming | null = null;
    let agreed = 0;

    const show = (shortcoming: Shortcoming, now: number, dwell: number) => {
        shown = shortcoming;
        until = now + dwell;
        candidate = null;
        agreed = 0;
    };

    return {
        /**
         * Records one frame's worst complaint.
         *
         * @param shortcoming null for a clean frame
         * @param now time in ms
         * @param timing the timing for this frame
         * @returns the complaint to display
         */
        observe(shortcoming: Shortcoming | null, now: number, timing = options): Shortcoming | null {
            if (!shortcoming) {
                candidate = null;
                agreed = 0;
                if (now >= until) shown = null;
            } else if (!shown || shortcoming === shown) {
                show(shortcoming, now, timing.dwell);
            } else {
                agreed = shortcoming === candidate ? agreed + 1 : 1;
                candidate = shortcoming;
                if (agreed >= timing.confirmations) show(shortcoming, now, timing.dwell);
            }
            return shown;
        },
        /** Takes the advice down at once. */
        clear() {
            shown = null;
            until = 0;
            candidate = null;
            agreed = 0;
        },
    };
}

/**
 * Measures how long the card in view has gone unrecognised, which is what lets a check in `hint`
 * mode speak up only when recognition is struggling.
 *
 * The wait starts with the first frame that shows a card, ends with a recognition, and starts over
 * once the card has been gone for `absentFrames` frames in a row; a single frame without a card is
 * a detection blink and keeps the wait going.
 *
 * @returns the clock
 */
export function createRecognitionWait() {
    let since: number | null = null;
    let absent = 0;
    return {
        /**
         * Records one finished frame
         *
         * @param card whether the frame showed a card
         * @param recognised whether the frame recognised it
         * @param now time in ms
         * @param absentFrames frames without a card before it counts as gone
         * @returns how long the card in view has gone unrecognised, in ms
         */
        observe(card: boolean, recognised: boolean, now: number, absentFrames = 2): number {
            if (recognised) {
                since = null;
                absent = 0;
                return 0;
            }
            if (!card) {
                absent += 1;
                if (absent >= absentFrames) since = null;
                return since === null ? 0 : now - since;
            }
            absent = 0;
            since ??= now;
            return now - since;
        },
        /** Forgets the wait, for a pause or a new session. */
        reset() {
            since = null;
            absent = 0;
        },
    };
}

/**
 * Picks the one complaint a frame should raise.
 *
 * A refusal is raised at once, since the frame was not recognised because of it. Advice from a
 * check that did not refuse waits until the card has gone unrecognised for `delay`: until then the
 * scanner is doing fine without it, and on the phone tests "hold still" interrupted cards that were
 * about to be recognised anyway.
 *
 * @param refusals what refused the frame, worst first
 * @param hints what was wrong without refusing it, worst first
 * @param waited how long the card in view has gone unrecognised, in ms
 * @param delay how long advice waits, in ms
 * @returns the complaint, null for none
 */
export function complaintOf(
    refusals: readonly Shortcoming[],
    hints: readonly Shortcoming[],
    waited: number,
    delay: number,
): Shortcoming | null {
    return refusals[0] ?? (waited >= delay ? (hints[0] ?? null) : null);
}
