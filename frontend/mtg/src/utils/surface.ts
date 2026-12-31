/**
 * Which surface this device shows a logged-in Account: the Classic layout or the Workspace.
 *
 * Kept in `localStorage`, like the theme: it is about the screen, not about the Account. A window
 * keeps the surface it opened with until the choice is made in it, so that no other one takes its
 * input away.
 */

import { loadChoice, saveChoice } from "src/utils/stored-choice";

/** The surface of the app */
export type SurfaceChoice = "classic" | "workspace";

/** Hears that its surface is to go, and calls `leave` once nothing is lost by that */
export type SurfaceGuard = (leave: () => void) => void;

const STORAGE_KEY = "mtg.surface";

const CHOICES: ReadonlyArray<SurfaceChoice> = ["classic", "workspace"];

const listeners = new Set<() => void>();

let shown: SurfaceChoice | null = null;
let guard: SurfaceGuard | null = null;

/**
 * The surface this device opens with, which another window may have chosen
 *
 * @returns the Classic layout unless the Workspace was chosen
 */
export function storedSurface(): SurfaceChoice {
    return loadChoice(STORAGE_KEY, CHOICES, "classic");
}

/**
 * The surface of this window
 *
 * @returns the Classic layout unless the Workspace was chosen
 */
export function currentSurface(): SurfaceChoice {
    shown ??= storedSurface();
    return shown;
}

/**
 * Chooses the surface, which switches it on the same URL: right away, or once the one on show lets go
 *
 * @param choice the surface
 */
export function chooseSurface(choice: SurfaceChoice): void {
    const change = () => {
        saveChoice(STORAGE_KEY, choice);
        shown = choice;
        for (const listener of listeners) listener();
    };
    if (guard === null || choice === currentSurface()) change();
    else guard(change);
}

/**
 * Lets the surface on show finish before another one takes its place
 *
 * @param next asked before each change
 *
 * @returns the way to stop being asked
 */
export function guardSurface(next: SurfaceGuard): () => void {
    guard = next;
    return () => {
        if (guard === next) guard = null;
    };
}

/**
 * Registers a listener for a new choice
 *
 * @param listener called after a choice
 *
 * @returns the way to stop listening
 */
export function subscribeSurface(listener: () => void): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
}
