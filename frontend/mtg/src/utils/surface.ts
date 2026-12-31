/**
 * Which surface this device shows a logged-in Account: the Classic layout or the Workspace.
 *
 * Kept in `localStorage`, like the theme: it is about the screen, not about the Account.
 */

import { loadChoice, saveChoice } from "src/utils/stored-choice";

/** The surface of the app */
export type SurfaceChoice = "classic" | "workspace";

/** Whether the profile settings offer the choice; the Workspace is opened to users with #779 */
export const SURFACE_OFFERED: boolean = false;

const STORAGE_KEY = "mtg.surface";

const CHOICES: ReadonlyArray<SurfaceChoice> = ["classic", "workspace"];

const listeners = new Set<() => void>();

/**
 * The chosen surface
 *
 * @returns the Classic layout unless the Workspace was chosen
 */
export function currentSurface(): SurfaceChoice {
    return loadChoice(STORAGE_KEY, CHOICES, "classic");
}

/**
 * Chooses the surface, which switches it right away on the same URL
 *
 * @param choice the surface
 */
export function chooseSurface(choice: SurfaceChoice): void {
    saveChoice(STORAGE_KEY, choice);
    for (const listener of listeners) listener();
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

/**
 * The surface this device opens with, which another window may have chosen
 *
 * @returns the Classic layout unless the Workspace was chosen
 */
export function storedSurface(): SurfaceChoice {
    return loadChoice(STORAGE_KEY, CHOICES, "classic");
}
