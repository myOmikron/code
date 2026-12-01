import {
    StackedLayout as CatalystStackedLayout,
    type ContentWidth,
    type NavCollapseBreakpoint,
    type StackedLayoutProps,
} from "../base/stacked-layout.tsx";
import { StackedLayout as ConsoleStackedLayout } from "../atlantis/stacked-layout.tsx";
import { themed } from "../../theme/themed.tsx";

export type { ContentWidth, NavCollapseBreakpoint, StackedLayoutProps };

/**
 * The app shell with the navigation on top: the navbar in a top bar, the sidebar behind a button
 * below `navCollapseBelow`
 *
 * @example
 * ```tsx
 * <StackedLayout navbar={<Navbar>...</Navbar>} sidebar={<Sidebar>...</Sidebar>}>
 *     <Outlet />
 * </StackedLayout>
 * ```
 */
export const StackedLayout = themed<StackedLayoutProps>("StackedLayout", {
    catalyst: CatalystStackedLayout,
    atlantis: ConsoleStackedLayout,
});
