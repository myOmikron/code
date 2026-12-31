/** How wide the navigation bar of the Workspace is, remembered on this device */

const STORAGE_KEY = "mtg.workspace.nav-width";

/** The width that fits the icons, in pixels */
export const NAV_NARROW = 52;

/** The widest it can be dragged, in pixels */
export const NAV_WIDEST = 320;

/** The width a narrow bar opens to without dragging, in pixels */
export const NAV_LABELLED = 208;

/** The least width labels are readable at, in pixels */
const LABELS_FROM = 128;

/**
 * Whether labels fit beside the icons
 *
 * @param width the width of the bar
 *
 * @returns whether they are shown
 */
export function showsLabels(width: number): boolean {
    return width >= LABELS_FROM;
}

/**
 * The width a drag comes to rest at
 *
 * @param width where the pointer let go
 *
 * @returns that width, or the narrow one where labels would not fit
 */
export function settleNavWidth(width: number): number {
    return showsLabels(width) ? Math.min(Math.round(width), NAV_WIDEST) : NAV_NARROW;
}

/** @returns the remembered width, the narrow one at first */
export function loadNavWidth(): number {
    try {
        return settleNavWidth(Number(localStorage.getItem(STORAGE_KEY)));
    } catch {
        return NAV_NARROW;
    }
}

/**
 * Remembers the width, tolerating unavailable storage
 *
 * @param width the width
 */
export function saveNavWidth(width: number): void {
    try {
        localStorage.setItem(STORAGE_KEY, String(width));
    } catch {
        return;
    }
}
