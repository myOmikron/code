/**
 * What a user can pick
 *
 * - `system`: the Catalyst look, light or dark as the operating system says
 * - `light`, `dark`: the Catalyst look, fixed
 * - `atlantis`: the console look of the Ancients, always dark
 */
export type Theme = "system" | "light" | "dark" | "atlantis";

/**
 * Which set of implementations the components render: the light and dark themes share one look
 */
export type Look = "catalyst" | "atlantis";

/** Every theme, in the order a selector lists them */
export const THEMES: readonly Theme[] = ["system", "light", "dark", "atlantis"];

/** The `localStorage` key, shared with the app's `public/theme.js` that applies the theme before the first paint */
export const THEME_STORAGE_KEY = "theme";

/**
 * Whether a string is one of the {@link THEMES}
 *
 * @param value the string to check
 * @returns `true` for a theme
 */
export function isTheme(value: unknown): value is Theme {
    return typeof value === "string" && (THEMES as readonly string[]).includes(value);
}

/**
 * The look a theme renders with
 *
 * @param theme the theme
 * @returns its look
 */
export function lookOf(theme: Theme): Look {
    return theme === "atlantis" ? "atlantis" : "catalyst";
}

/**
 * The stored theme of this browser
 *
 * @param fallback the theme when none is stored or the stored one is unknown
 * @returns the theme
 */
export function storedTheme(fallback: Theme): Theme {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    return isTheme(stored) ? stored : fallback;
}

/**
 * Remembers a theme in this browser; the app's default is stored as the absence of a key
 *
 * @param theme the theme
 * @param fallback the app's default theme
 */
export function storeTheme(theme: Theme, fallback: Theme) {
    if (theme === fallback) localStorage.removeItem(THEME_STORAGE_KEY);
    else localStorage.setItem(THEME_STORAGE_KEY, theme);
}

/**
 * Whether a theme is dark right now
 *
 * @param theme the theme
 * @returns `true` for dark
 */
export function isDarkTheme(theme: Theme): boolean {
    if (theme === "system") return window.matchMedia("(prefers-color-scheme: dark)").matches;
    return theme !== "light";
}

/**
 * Puts a theme on `<html>`: the `dark` class every `dark:` variant hangs off, `data-theme` for
 * the Atlantis base styles and the `color-scheme` of native controls
 *
 * @param theme the theme
 */
export function applyTheme(theme: Theme) {
    const root = document.documentElement;
    const dark = isDarkTheme(theme);

    root.classList.toggle("dark", dark);
    root.style.colorScheme = dark ? "dark" : "light";
    if (theme === "atlantis") root.dataset.theme = "atlantis";
    else delete root.dataset.theme;
}
