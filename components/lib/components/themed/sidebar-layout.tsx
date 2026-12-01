import { SidebarLayout as CatalystSidebarLayout, type SidebarLayoutProps } from "../base/sidebar-layout.tsx";
import { SidebarLayout as ConsoleSidebarLayout } from "../atlantis/sidebar-layout.tsx";
import { themed } from "../../theme/themed.tsx";

export type { SidebarLayoutProps };

/**
 * The app shell with a sidebar from `lg` on; below it a top bar with the `navbar`, and either the
 * `tabBar` at the bottom edge or, without one, a button that opens the sidebar
 *
 * The Atlantis look frames it all in the console frame and writes `title`, `left`, `right` and
 * `footer` into the frame's lines.
 *
 * @example
 * ```tsx
 * <SidebarLayout
 *     navbar={<span>Home</span>}
 *     sidebar={<Sidebar>...</Sidebar>}
 *     tabBar={<TabBar>...</TabBar>}
 * >
 *     <Outlet />
 * </SidebarLayout>
 * ```
 */
export const SidebarLayout = themed<SidebarLayoutProps>("SidebarLayout", {
    catalyst: CatalystSidebarLayout,
    atlantis: ConsoleSidebarLayout,
});
