import type React from "react";
import * as Headless from "@headlessui/react";
import {
    Dropdown,
    DropdownDescription as CatalystDropdownDescription,
    DropdownDivider as CatalystDropdownDivider,
    DropdownHeader as CatalystDropdownHeader,
    DropdownHeading as CatalystDropdownHeading,
    DropdownItem as CatalystDropdownItem,
    DropdownLabel as CatalystDropdownLabel,
    DropdownMenu as CatalystDropdownMenu,
    DropdownSection as CatalystDropdownSection,
    DropdownShortcut as CatalystDropdownShortcut,
    type DropdownDescriptionProps,
    type DropdownDividerProps,
    type DropdownHeadingProps,
    type DropdownItemProps,
    type DropdownLabelProps,
    type DropdownMenuProps,
    type DropdownSectionProps,
    type DropdownShortcutProps,
} from "../base/dropdown.tsx";
import {
    DropdownDescription as ConsoleDropdownDescription,
    DropdownDivider as ConsoleDropdownDivider,
    DropdownHeader as ConsoleDropdownHeader,
    DropdownHeading as ConsoleDropdownHeading,
    DropdownItem as ConsoleDropdownItem,
    DropdownLabel as ConsoleDropdownLabel,
    DropdownMenu as ConsoleDropdownMenu,
    DropdownSection as ConsoleDropdownSection,
    DropdownShortcut as ConsoleDropdownShortcut,
} from "../atlantis/dropdown.tsx";
import { themed } from "../../theme/themed.tsx";
import { Button } from "./button.tsx";

export type {
    DropdownDescriptionProps,
    DropdownDividerProps,
    DropdownHeadingProps,
    DropdownItemProps,
    DropdownLabelProps,
    DropdownMenuProps,
    DropdownSectionProps,
    DropdownShortcutProps,
};

export { Dropdown };

/**
 * The properties for {@link DropdownButton}
 */
export type DropdownButtonProps<T extends React.ElementType = typeof Button> = {
    /** Additional CSS classes */
    className?: string;
} & Omit<Headless.MenuButtonProps<T>, "className">;

/**
 * The button that opens a {@link Dropdown}, a {@link Button} of the current look unless `as` says
 * otherwise; it takes every property of a {@link Button}
 */
export function DropdownButton<T extends React.ElementType = typeof Button>(props: DropdownButtonProps<T>) {
    const { as = Button, ...other } = props as DropdownButtonProps<typeof Button>;
    return <Headless.MenuButton as={as} {...other} />;
}

/**
 * The popup of a {@link Dropdown}
 */
export const DropdownMenu = themed<DropdownMenuProps>("DropdownMenu", {
    catalyst: CatalystDropdownMenu,
    atlantis: ConsoleDropdownMenu,
});

/**
 * One entry of a {@link DropdownMenu}: a router link with `href`, a button otherwise; `danger`
 * marks it red
 */
export const DropdownItem = themed<DropdownItemProps>("DropdownItem", {
    catalyst: CatalystDropdownItem,
    atlantis: ConsoleDropdownItem,
});

/**
 * A block of content atop a {@link DropdownMenu} that is not an item
 */
export const DropdownHeader = themed<React.ComponentPropsWithoutRef<"div">>("DropdownHeader", {
    catalyst: CatalystDropdownHeader,
    atlantis: ConsoleDropdownHeader,
});

/**
 * Items of a {@link DropdownMenu} that belong together
 */
export const DropdownSection = themed<DropdownSectionProps>("DropdownSection", {
    catalyst: CatalystDropdownSection,
    atlantis: ConsoleDropdownSection,
});

/**
 * The title of a {@link DropdownSection}
 */
export const DropdownHeading = themed<DropdownHeadingProps>("DropdownHeading", {
    catalyst: CatalystDropdownHeading,
    atlantis: ConsoleDropdownHeading,
});

/**
 * A line between parts of a {@link DropdownMenu}
 */
export const DropdownDivider = themed<DropdownDividerProps>("DropdownDivider", {
    catalyst: CatalystDropdownDivider,
    atlantis: ConsoleDropdownDivider,
});

/**
 * The name of a {@link DropdownItem}
 */
export const DropdownLabel = themed<DropdownLabelProps>("DropdownLabel", {
    catalyst: CatalystDropdownLabel,
    atlantis: ConsoleDropdownLabel,
});

/**
 * Detail of a {@link DropdownItem}
 */
export const DropdownDescription = themed<DropdownDescriptionProps>("DropdownDescription", {
    catalyst: CatalystDropdownDescription,
    atlantis: ConsoleDropdownDescription,
});

/**
 * The keyboard shortcut of a {@link DropdownItem}
 */
export const DropdownShortcut = themed<DropdownShortcutProps>("DropdownShortcut", {
    catalyst: CatalystDropdownShortcut,
    atlantis: ConsoleDropdownShortcut,
});
