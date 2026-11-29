//! How long the live scanner waits after one recognition step before it starts the next.
//!
//! Waiting saves battery and heat, but a pause while a card sits unrecognised in the guide only
//! delays the answer the player is holding still for. So the pause depends on what the last step
//! saw: next to none while a present card is still being searched on a fast backend, the idle
//! floor otherwise.
import type { PacingTuning } from "./scanner-tuning";

/** Longest pause between two steps, in ms */
export const MAX_SCAN_DELAY_MS = 2000;

/** What the last recognition step saw and ran on. */
export type PacingState = {
    /** How long the step took, in ms */
    elapsedMs: number;
    /** Whether a card was in the guide and the step did not recognise it */
    searching: boolean;
    /** Whether the device runs the model on WebGPU outside WebKit, so back-to-back steps leave the main thread free */
    fast: boolean;
};

/**
 * The pause before the next recognition step
 *
 * @param state what the last step saw and ran on
 * @param pacing the configured pauses
 * @returns the pause in ms; 0 means on the next camera frame
 */
export function scanDelay(state: PacingState, pacing: PacingTuning): number {
    if (state.searching && state.fast) return pacing.searchingMs;
    return Math.max(pacing.idleMs, Math.min(MAX_SCAN_DELAY_MS, state.elapsedMs / 2));
}
