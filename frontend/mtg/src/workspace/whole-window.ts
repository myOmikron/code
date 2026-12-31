/** The pages outside the Workspace that are sized to the whole window and have a way out of their own */

const WHOLE_WINDOW = [
    /^\/scan\/live(?:\/|$)/,
    /^\/game-utils\/life-tracker(?:\/|$)/,
    /^\/tournaments\/[^/]+\/matches\/[^/]+\/life\/?$/,
    /^\/auth(?:\/|$)/,
];

/**
 * Whether a Classic page needs the whole window, so that no bar fits above it
 *
 * @param href its URL below the origin
 *
 * @returns the answer
 */
export function takesWholeWindow(href: string): boolean {
    const path = href.split(/[?#]/)[0];
    return WHOLE_WINDOW.some((pattern) => pattern.test(path));
}
