import type React from "react";
import {
    TabBar as CatalystTabBar,
    TabBarButton as CatalystTabBarButton,
    TabBarGate as CatalystTabBarGate,
    TabBarItem as CatalystTabBarItem,
    type TabBarButtonProps,
    type TabBarGateProps,
    type TabBarItemProps,
} from "../base/tab-bar.tsx";
import {
    TabBar as ConsoleTabBar,
    TabBarButton as ConsoleTabBarButton,
    TabBarGate as ConsoleTabBarGate,
    TabBarItem as ConsoleTabBarItem,
} from "../atlantis/tab-bar.tsx";
import { themed } from "../../theme/themed.tsx";

export type { TabBarButtonProps, TabBarGateProps, TabBarItemProps };

/**
 * The bottom navigation below the `lg` breakpoint: three to five destinations in thumb reach, the
 * rest behind a {@link TabBarButton} that opens a `Sheet`; hand it to `SidebarLayout` as `tabBar`
 */
export const TabBar = themed<React.ComponentPropsWithoutRef<"nav">>("TabBar", {
    catalyst: CatalystTabBar,
    atlantis: ConsoleTabBar,
});

/**
 * One destination of the {@link TabBar}, lit while its route is open
 */
export const TabBarItem = themed<TabBarItemProps>("TabBarItem", {
    catalyst: CatalystTabBarItem,
    atlantis: ConsoleTabBarItem,
});

/**
 * A tab of the {@link TabBar} that acts instead of navigating, the "More" tab
 */
export const TabBarButton = themed<TabBarButtonProps>("TabBarButton", {
    catalyst: CatalystTabBarButton,
    atlantis: ConsoleTabBarButton,
});

/**
 * The raised centre tab of the {@link TabBar}: a circle with the `icon`, the gate ring in Atlantis
 */
export const TabBarGate = themed<TabBarGateProps>("TabBarGate", {
    catalyst: CatalystTabBarGate,
    atlantis: ConsoleTabBarGate,
});
