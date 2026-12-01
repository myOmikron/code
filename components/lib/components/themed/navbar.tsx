import type React from "react";
import {
    Navbar as CatalystNavbar,
    NavbarDivider as CatalystNavbarDivider,
    NavbarItem as CatalystNavbarItem,
    NavbarLabel as CatalystNavbarLabel,
    NavbarSection as CatalystNavbarSection,
    NavbarSpacer as CatalystNavbarSpacer,
    type NavbarItemProps,
} from "../base/navbar.tsx";
import {
    Navbar as ConsoleNavbar,
    NavbarDivider as ConsoleNavbarDivider,
    NavbarItem as ConsoleNavbarItem,
    NavbarLabel as ConsoleNavbarLabel,
    NavbarSection as ConsoleNavbarSection,
    NavbarSpacer as ConsoleNavbarSpacer,
} from "../atlantis/navbar.tsx";
import { themed } from "../../theme/themed.tsx";

export type { NavbarItemProps };

/**
 * A horizontal navigation bar
 *
 * @example
 * ```tsx
 * <Navbar>
 *     <NavbarSection>
 *         <NavbarItem href="/">Home</NavbarItem>
 *     </NavbarSection>
 *     <NavbarSpacer />
 *     <NavbarSection>
 *         <NavbarItem href="/profile">Profile</NavbarItem>
 *     </NavbarSection>
 * </Navbar>
 * ```
 */
export const Navbar = themed<React.ComponentPropsWithoutRef<"nav">>("Navbar", {
    catalyst: CatalystNavbar,
    atlantis: ConsoleNavbar,
});

/**
 * An upright line between parts of a {@link Navbar}
 */
export const NavbarDivider = themed<React.ComponentPropsWithoutRef<"div">>("NavbarDivider", {
    catalyst: CatalystNavbarDivider,
    atlantis: ConsoleNavbarDivider,
});

/**
 * {@link NavbarItem}s that belong together
 */
export const NavbarSection = themed<React.ComponentPropsWithoutRef<"div">>("NavbarSection", {
    catalyst: CatalystNavbarSection,
    atlantis: ConsoleNavbarSection,
});

/**
 * Pushes everything after it to the right edge of the {@link Navbar}
 */
export const NavbarSpacer = themed<React.ComponentPropsWithoutRef<"div">>("NavbarSpacer", {
    catalyst: CatalystNavbarSpacer,
    atlantis: ConsoleNavbarSpacer,
});

/**
 * An entry of a {@link NavbarSection}: a router link with `href`, marked while its route is open
 * or it is `current`; a button otherwise
 */
export const NavbarItem = themed<NavbarItemProps>("NavbarItem", {
    catalyst: CatalystNavbarItem,
    atlantis: ConsoleNavbarItem,
});

/**
 * The text of a {@link NavbarItem}
 */
export const NavbarLabel = themed<React.ComponentPropsWithoutRef<"span">>("NavbarLabel", {
    catalyst: CatalystNavbarLabel,
    atlantis: ConsoleNavbarLabel,
});
