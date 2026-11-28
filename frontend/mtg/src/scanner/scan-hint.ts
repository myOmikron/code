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
