import type React from "react";
import {
    Sidebar as CatalystSidebar,
    SidebarBody as CatalystSidebarBody,
    SidebarDivider as CatalystSidebarDivider,
    SidebarFooter as CatalystSidebarFooter,
    SidebarHeader as CatalystSidebarHeader,
    SidebarHeading as CatalystSidebarHeading,
    SidebarItem as CatalystSidebarItem,
    SidebarLabel as CatalystSidebarLabel,
    SidebarSection as CatalystSidebarSection,
    SidebarSpacer as CatalystSidebarSpacer,
    type SidebarItemProps,
} from "../base/sidebar.tsx";
import {
    Sidebar as ConsoleSidebar,
    SidebarBody as ConsoleSidebarBody,
    SidebarDivider as ConsoleSidebarDivider,
    SidebarFooter as ConsoleSidebarFooter,
    SidebarHeader as ConsoleSidebarHeader,
    SidebarHeading as ConsoleSidebarHeading,
    SidebarItem as ConsoleSidebarItem,
    SidebarLabel as ConsoleSidebarLabel,
    SidebarSection as ConsoleSidebarSection,
    SidebarSpacer as ConsoleSidebarSpacer,
} from "../atlantis/sidebar.tsx";
import { themed } from "../../theme/themed.tsx";

export type { SidebarItemProps };

/**
 * The navigation column: {@link SidebarHeader}, {@link SidebarBody} and {@link SidebarFooter}
 *
 * @example
 * ```tsx
 * <Sidebar>
 *     <SidebarBody>
 *         <SidebarSection>
 *             <SidebarItem href="/events">
 *                 <CalendarIcon />
 *                 <SidebarLabel>Events</SidebarLabel>
 *             </SidebarItem>
 *         </SidebarSection>
 *     </SidebarBody>
 * </Sidebar>
 * ```
 */
export const Sidebar = themed<React.ComponentPropsWithoutRef<"nav">>("Sidebar", {
    catalyst: CatalystSidebar,
    atlantis: ConsoleSidebar,
});

/**
 * The top of a {@link Sidebar}, for the app's brand
 */
export const SidebarHeader = themed<React.ComponentPropsWithoutRef<"div">>("SidebarHeader", {
    catalyst: CatalystSidebarHeader,
    atlantis: ConsoleSidebarHeader,
});

/**
 * The scrolling middle of a {@link Sidebar}
 */
export const SidebarBody = themed<React.ComponentPropsWithoutRef<"div">>("SidebarBody", {
    catalyst: CatalystSidebarBody,
    atlantis: ConsoleSidebarBody,
});

/**
 * The bottom of a {@link Sidebar}, for the account
 */
export const SidebarFooter = themed<React.ComponentPropsWithoutRef<"div">>("SidebarFooter", {
    catalyst: CatalystSidebarFooter,
    atlantis: ConsoleSidebarFooter,
});

/**
 * A group of {@link SidebarItem}s, optionally titled with a {@link SidebarHeading}
 */
export const SidebarSection = themed<React.ComponentPropsWithoutRef<"div">>("SidebarSection", {
    catalyst: CatalystSidebarSection,
    atlantis: ConsoleSidebarSection,
});

/**
 * A line between parts of a {@link Sidebar}
 */
export const SidebarDivider = themed<React.ComponentPropsWithoutRef<"hr">>("SidebarDivider", {
    catalyst: CatalystSidebarDivider,
    atlantis: ConsoleSidebarDivider,
});

/**
 * Pushes everything after it to the bottom of the {@link SidebarBody}
 */
export const SidebarSpacer = themed<React.ComponentPropsWithoutRef<"div">>("SidebarSpacer", {
    catalyst: CatalystSidebarSpacer,
    atlantis: ConsoleSidebarSpacer,
});

/**
 * The title of a {@link SidebarSection}
 */
export const SidebarHeading = themed<React.ComponentPropsWithoutRef<"h3">>("SidebarHeading", {
    catalyst: CatalystSidebarHeading,
    atlantis: ConsoleSidebarHeading,
});

/**
 * A navigation entry, lit while its route is open or it is `current`; a button without `href`.
 * Tapped inside a {@link Sheet} or another dialog, it closes it.
 */
export const SidebarItem = themed<SidebarItemProps>("SidebarItem", {
    catalyst: CatalystSidebarItem,
    atlantis: ConsoleSidebarItem,
});

/**
 * The text of a {@link SidebarItem}
 */
export const SidebarLabel = themed<React.ComponentPropsWithoutRef<"span">>("SidebarLabel", {
    catalyst: CatalystSidebarLabel,
    atlantis: ConsoleSidebarLabel,
});
