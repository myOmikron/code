/*
 * Puts the stored theme on <html> before the first paint, so the page never flashes in the wrong
 * theme on its way in.
 *
 * Its own file rather than an inline script: inline would force the content security policy to
 * allow `unsafe-inline` for scripts. Referenced from index.html as a plain blocking script in the
 * head. Copied from `components/public/theme.js`, `fallback` is the `defaultTheme` of the app's
 * `ThemeProvider`.
 */
(function () {
    var fallback = "atlantis";
    var theme = localStorage.getItem("theme");
    if (["system", "light", "dark", "atlantis"].indexOf(theme) < 0) theme = fallback;
    var dark = theme === "system" ? window.matchMedia("(prefers-color-scheme: dark)").matches : theme !== "light";
    var root = document.documentElement;
    root.classList.toggle("dark", dark);
    root.style.colorScheme = dark ? "dark" : "light";
    if (theme === "atlantis") root.dataset.theme = "atlantis";
})();
