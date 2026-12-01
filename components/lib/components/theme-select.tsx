import { useTranslation } from "react-i18next";
import { ComputerDesktopIcon, MoonIcon, SunIcon, SparklesIcon } from "@heroicons/react/20/solid";
import { Listbox, ListboxLabel, ListboxOption } from "./themed/listbox.tsx";
import { useTheme } from "../theme/theme-provider.tsx";
import type { Theme } from "../theme/theme.ts";

/** The icon of each theme in the list */
const ICONS: Record<Theme, typeof SunIcon> = {
    system: ComputerDesktopIcon,
    light: SunIcon,
    dark: MoonIcon,
    atlantis: SparklesIcon,
};

/**
 * The properties for {@link ThemeSelect}
 */
export type ThemeSelectProps = {
    /** Names the list for assistive technology when no `Label` belongs to it */
    "aria-label"?: string;
    /** Additional classes */
    className?: string;
};

/**
 * A list to pick the theme of the surrounding `ThemeProvider` from: the themes the app offers
 *
 * The labels come from the app's general namespace: `label.theme-system`, `label.theme-light`,
 * `label.theme-dark` and `label.theme-atlantis`.
 */
export function ThemeSelect(props: ThemeSelectProps) {
    const [tg] = useTranslation();
    const { theme, themes, setTheme } = useTheme();

    return (
        <Listbox<Theme> value={theme} onChange={setTheme} aria-label={props["aria-label"]} className={props.className}>
            {themes.map((option) => {
                const Icon = ICONS[option];
                return (
                    <ListboxOption key={option} value={option}>
                        <Icon data-slot={"icon"} />
                        <ListboxLabel>{tg(`label.theme-${option}`)}</ListboxLabel>
                    </ListboxOption>
                );
            })}
        </Listbox>
    );
}
