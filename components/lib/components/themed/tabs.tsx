import {
    TabItem as CatalystTabItem,
    TabList as CatalystTabList,
    TabPanel as CatalystTabPanel,
    TabPanels as CatalystTabPanels,
    Tabs as CatalystTabs,
    type TabItemProps,
    type TabListProps,
    type TabPanelsProps,
    type TabsProps,
} from "../base/tabs.tsx";
import {
    Tab as ConsoleTab,
    TabList as ConsoleTabList,
    TabPanel as ConsoleTabPanel,
    TabPanels as ConsoleTabPanels,
    Tabs as ConsoleTabs,
} from "../atlantis/tabs.tsx";
import { themed } from "../../theme/themed.tsx";

export type { TabItemProps, TabListProps, TabPanelsProps, TabsProps };

/**
 * Views of one page behind a row of tabs; for tabs that lead to routes use `TabMenu`
 */
export const Tabs = themed<TabsProps>("Tabs", { catalyst: CatalystTabs, atlantis: ConsoleTabs });

/**
 * The row of {@link TabItem}s
 */
export const TabList = themed<TabListProps>("TabList", { catalyst: CatalystTabList, atlantis: ConsoleTabList });

/**
 * One tab of a {@link TabList}, marked while selected
 */
export const TabItem = themed<TabItemProps>("TabItem", { catalyst: CatalystTabItem, atlantis: ConsoleTab });

/**
 * Holds the {@link TabPanel}s, only the selected one is shown
 */
export const TabPanels = themed<TabPanelsProps>("TabPanels", {
    catalyst: CatalystTabPanels,
    atlantis: ConsoleTabPanels,
});

/**
 * The content of one {@link TabItem}
 */
export const TabPanel = themed<TabPanelsProps>("TabPanel", { catalyst: CatalystTabPanel, atlantis: ConsoleTabPanel });
