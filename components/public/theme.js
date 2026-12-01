/*
 * Applies the stored theme before the first paint, so the page does not flash in the wrong theme
 * while the bundle loads. Copy it to the app's `public/theme.js`, set `fallback` to the
 * `defaultTheme` of the app's `ThemeProvider` and load it as a blocking script in the `<head>`.
 * Mirrors `storedTheme` and `applyTheme` of `lib/theme/theme.ts`.
 */
(function () {
    var fallback = "system";
    var theme = localStorage.getItem("theme");
    if (["system", "light", "dark", "atlantis"].indexOf(theme) < 0) theme = fallback;
    var dark = theme === "system" ? window.matchMedia("(prefers-color-scheme: dark)").matches : theme !== "light";
    var root = document.documentElement;
    root.classList.toggle("dark", dark);
    root.style.colorScheme = dark ? "dark" : "light";
    if (theme === "atlantis") root.dataset.theme = "atlantis";
})();
