import {
    LocalTab as CatalystLocalTab,
    Tab as CatalystTab,
    TabMenu as CatalystTabMenu,
    type LocalTabProps,
    type TabLayoutProps as TabMenuProps,
    type TabProps,
} from "../base/tab-menu.tsx";
import { LocalTab as ConsoleLocalTab, Tab as ConsoleTab, TabMenu as ConsoleTabMenu } from "../atlantis/tab-menu.tsx";
import { themed } from "../../theme/themed.tsx";

export type { LocalTabProps, TabMenuProps, TabProps };

/**
 * A row of tabs, {@link Tab}s that lead to routes or {@link LocalTab}s that switch a view in the page
 *
 * @example
 * ```tsx
 * <TabMenu>
 *     <Tab href={"/settings/general"}>General</Tab>
 *     <Tab href={"/settings/security"}>Security</Tab>
 * </TabMenu>
 * ```
 */
export const TabMenu = themed<TabMenuProps>("TabMenu", { catalyst: CatalystTabMenu, atlantis: ConsoleTabMenu });

/**
 * A tab of a {@link TabMenu} that leads to a route, marked while the route is open
 */
export const Tab = themed<TabProps>("Tab", { catalyst: CatalystTab, atlantis: ConsoleTab });

/**
 * A tab of a {@link TabMenu} that switches a view inside the page, marked while `active`
 */
export const LocalTab = themed<LocalTabProps>("LocalTab", { catalyst: CatalystLocalTab, atlantis: ConsoleLocalTab });
