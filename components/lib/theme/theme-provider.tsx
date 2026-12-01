import React from "react";
import { applyTheme, lookOf, storedTheme, storeTheme, THEMES, type Look, type Theme } from "./theme.ts";

/**
 * What {@link useTheme} returns
 */
export type ThemeState = {
    /** The theme the user picked */
    theme: Theme;
    /** The look that theme renders with */
    look: Look;
    /** The themes this app offers, in the order a selector lists them */
    themes: readonly Theme[];
    /** Switch to another theme and remember it in this browser */
    setTheme: (theme: Theme) => void;
};

/**
 * What switching the theme does outside a {@link ThemeProvider}: nothing
 */
function ignoreTheme() {}

/** Outside a {@link ThemeProvider} components render the Catalyst look and nothing can switch it */
const ThemeContext = React.createContext<ThemeState>({
    theme: "system",
    look: "catalyst",
    themes: THEMES,
    setTheme: ignoreTheme,
});

/**
 * The properties for {@link ThemeProvider}
 */
export type ThemeProviderProps = {
    /** The theme when this browser has none stored, `system` by default */
    defaultTheme?: Theme;
    /** The themes the app offers, all of them by default */
    themes?: readonly Theme[];
    /** The app */
    children: React.ReactNode;
};

/**
 * Holds the theme of the app: it applies the theme to `<html>`, stores it in this browser and
 * follows the operating system while the theme is `system`
 *
 * Render it once around the app. Every component of this library below it renders the look of
 * the theme; a theme switch remounts the components whose look changes.
 */
export function ThemeProvider(props: ThemeProviderProps) {
    const { defaultTheme = "system", themes = THEMES, children } = props;

    const [theme, setThemeState] = React.useState<Theme>(() => {
        const stored = storedTheme(defaultTheme);
        return themes.includes(stored) ? stored : defaultTheme;
    });

    React.useLayoutEffect(() => applyTheme(theme), [theme]);

    React.useEffect(() => {
        if (theme !== "system") return;
        const query = window.matchMedia("(prefers-color-scheme: dark)");
        /** Follows the operating system to light or dark */
        const onChange = () => {
            applyTheme("system");
        };
        query.addEventListener("change", onChange);
        return () => query.removeEventListener("change", onChange);
    }, [theme]);

    const setTheme = React.useCallback(
        /**
         * Stores a theme and switches to it
         *
         * @param next the theme
         */
        (next: Theme) => {
            storeTheme(next, defaultTheme);
            setThemeState(next);
        },
        [defaultTheme],
    );

    const value = React.useMemo(() => ({ theme, look: lookOf(theme), themes, setTheme }), [theme, themes, setTheme]);

    return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

/**
 * The theme of the surrounding {@link ThemeProvider}
 *
 * @returns the theme, its look and a way to switch it
 */
export function useTheme(): ThemeState {
    return React.useContext(ThemeContext);
}

/**
 * The properties for {@link LookProvider}
 */
export type LookProviderProps = {
    /** The look the components below render */
    look: Look;
    /** The components */
    children: React.ReactNode;
};

/**
 * Pins the look of a subtree, whatever the app's theme is: for previews of a theme
 */
export function LookProvider(props: LookProviderProps) {
    const outer = useTheme();
    const value = React.useMemo(() => ({ ...outer, look: props.look }), [outer, props.look]);
    return <ThemeContext.Provider value={value}>{props.children}</ThemeContext.Provider>;
}

/**
 * The look the components render right now
 *
 * @returns the look
 */
export function useLook(): Look {
    return React.useContext(ThemeContext).look;
}
