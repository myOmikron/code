import type React from "react";
import clsx from "clsx";
import * as Headless from "@headlessui/react";

/**
 * The properties for {@link Tabs}
 */
export type TabsProps = {
    /** Additional classes */
    className?: string;
    /** A {@link TabList} and the {@link TabPanels} */
    children?: React.ReactNode;
} & Omit<Headless.TabGroupProps, "className" | "children" | "as">;

/**
 * Views of one page behind a row of tabs, the selected tab underlined
 *
 * Controlled with `selectedIndex` and `onChange`, or uncontrolled with `defaultIndex`. For tabs
 * that lead to routes use `TabMenu`.
 *
 * @example
 * ```tsx
 * <Tabs>
 *     <TabList>
 *         <TabItem>Today</TabItem>
 *         <TabItem>Week</TabItem>
 *     </TabList>
 *     <TabPanels>
 *         <TabPanel>...</TabPanel>
 *         <TabPanel>...</TabPanel>
 *     </TabPanels>
 * </Tabs>
 * ```
 */
export function Tabs(props: TabsProps) {
    const { className, ...other } = props;
    return <Headless.TabGroup {...other} className={clsx(className, "flex flex-col gap-4")} />;
}

/**
 * The properties for {@link TabList}
 */
export type TabListProps = {
    /** Additional classes */
    className?: string;
    /** The {@link TabItem}s */
    children?: React.ReactNode;
};

/**
 * The row of {@link TabItem}s on a line, it scrolls sideways when the tabs do not fit
 */
export function TabList(props: TabListProps) {
    return (
        <Headless.TabList
            className={clsx(
                props.className,
                "flex [scrollbar-width:none] gap-6 overflow-x-auto overscroll-x-contain border-b border-zinc-950/10 dark:border-white/10 [&::-webkit-scrollbar]:hidden",
            )}
        >
            {props.children}
        </Headless.TabList>
    );
}

/**
 * The properties for {@link TabItem}
 */
export type TabItemProps = {
    /** Refuse selecting this tab */
    disabled?: boolean;
    /** Additional classes */
    className?: string;
    /** The tab's name, optionally led by an icon with `data-slot="icon"` */
    children?: React.ReactNode;
};

/**
 * One tab of a {@link TabList}, underlined while selected
 *
 * Below `sm` it is 44px tall.
 */
export function TabItem(props: TabItemProps) {
    return (
        <Headless.Tab
            disabled={props.disabled}
            className={clsx(
                props.className,
                "-mb-px flex min-h-11 shrink-0 cursor-pointer items-center gap-2 border-b-2 border-transparent pb-2 text-base/6 font-medium whitespace-nowrap text-zinc-500 outline-none sm:min-h-0 sm:text-sm/5 dark:text-zinc-400",
                "data-hover:text-zinc-950 dark:data-hover:text-white",
                "data-focus:outline-2 data-focus:outline-offset-2 data-focus:outline-blue-500",
                "data-selected:border-zinc-950 data-selected:text-zinc-950 dark:data-selected:border-white dark:data-selected:text-white",
                "data-disabled:cursor-default data-disabled:opacity-50",
                "*:data-[slot=icon]:size-5 *:data-[slot=icon]:shrink-0 sm:*:data-[slot=icon]:size-4",
            )}
        >
            {props.children}
        </Headless.Tab>
    );
}

/**
 * The properties for {@link TabPanels} and {@link TabPanel}
 */
export type TabPanelsProps = {
    /** Additional classes */
    className?: string;
    /** One {@link TabPanel} per {@link TabItem} in {@link TabPanels}, the content in a {@link TabPanel} */
    children?: React.ReactNode;
};

/**
 * Holds the {@link TabPanel}s, only the selected one is shown
 */
export function TabPanels(props: TabPanelsProps) {
    return <Headless.TabPanels className={props.className}>{props.children}</Headless.TabPanels>;
}

/**
 * The content of one {@link TabItem}
 */
export function TabPanel(props: TabPanelsProps) {
    return (
        <Headless.TabPanel
            className={clsx(
                props.className,
                "focus:outline-hidden data-focus:outline-2 data-focus:outline-offset-2 data-focus:outline-blue-500",
            )}
        >
            {props.children}
        </Headless.TabPanel>
    );
}
