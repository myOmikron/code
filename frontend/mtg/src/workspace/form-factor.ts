import { useSyncExternalStore } from "react";
import type { FormFactor } from "src/workspace/saved-workspace";

/** The window on a computer that shows more than one Tab at a time is at least this wide, in pixels */
const WIDE_WINDOW = 768;

/** The windows too narrow for a left and a right edge beside a middle that is still of use */
const CRAMPED = "(max-width: 1079.98px)";

/**
 * A touch screen whose short side is below this is a phone, whichever way it is turned, and so is a
 * narrower part of a split one, in pixels
 */
const PHONE_SHORT_SIDE = 600;

/** What tells a phone from everything larger */
export type Screen = {
    /** The width of the window */
    width: number;
    /** The short side of the whole screen, whichever way it is turned */
    shortSide: number;
    /** Whether a finger is what points at it */
    touch: boolean;
};

/**
 * The kind of window a screen makes. Turning a device never changes it: held either way its window is
 * at least as wide as the short side of the screen. The on-screen keyboard changes nothing, since only
 * the width of the window counts.
 *
 * @param screen the screen and the window on it
 * @param screen.width the width of the window
 * @param screen.shortSide the short side of the whole screen
 * @param screen.touch whether a finger is what points at it
 *
 * @returns the kind of window
 */
export function formFactorOf({ width, shortSide, touch }: Screen): FormFactor {
    const phone = touch ? Math.min(width, shortSide) < PHONE_SHORT_SIDE : width < WIDE_WINDOW;
    return phone ? "phone" : "desktop";
}

/** @returns the kind of window right now */
function current(): FormFactor {
    return formFactorOf({
        width: window.innerWidth,
        shortSide: Math.min(window.screen.width, window.screen.height),
        touch: window.matchMedia("(pointer: coarse)").matches,
    });
}

/**
 * Follows the size of the window
 *
 * @param listener called when it changes
 *
 * @returns the way to stop listening
 */
function subscribe(listener: () => void): () => void {
    window.addEventListener("resize", listener);
    return () => window.removeEventListener("resize", listener);
}

/**
 * The kind of window the Workspace runs in, each with an arrangement of its own
 *
 * @returns the phone for narrow windows and for phones, held upright or sideways, else the desktop
 */
export function useFormFactor(): FormFactor {
    return useSyncExternalStore(subscribe, current);
}

/** @returns whether the window only has room for one of the left and right edges */
export function isCramped(): boolean {
    return window.matchMedia(CRAMPED).matches;
}

/**
 * Tells when the window starts or stops having room for both the left and the right edge
 *
 * @param listener called when it changes
 *
 * @returns the way to stop listening
 */
export function onCrampedChange(listener: () => void): () => void {
    const query = window.matchMedia(CRAMPED);
    query.addEventListener("change", listener);
    return () => query.removeEventListener("change", listener);
}
