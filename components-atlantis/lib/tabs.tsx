import React from "react";
import clsx from "clsx";
import * as Headless from "@headlessui/react";
import { CUT, FOCUS } from "./shape.ts";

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
 * Views of one page behind a row of tabs, the selected tab filled teal
 *
 * Controlled with `selectedIndex` and `onChange`, or uncontrolled with `defaultIndex`.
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
    /** The {@link Tab}s */
    children?: React.ReactNode;
};

/**
 * The row of {@link Tab}s on a teal line, it scrolls sideways when the tabs do not fit
 */
export function TabList(props: TabListProps) {
    return (
        <Headless.TabList
            className={clsx(
                props.className,
                "border-atl-line flex [scrollbar-width:none] gap-1 overflow-x-auto overscroll-x-contain border-b",
            )}
        >
            {props.children}
        </Headless.TabList>
    );
}

/**
 * The properties for {@link Tab}
 */
export type TabProps = {
    /** Refuse selecting this tab */
    disabled?: boolean;
    /** Additional classes */
    className?: string;
    /** The tab's name, optionally led by an icon with `data-slot="icon"` */
    children?: React.ReactNode;
};

/**
 * One tab of a {@link TabList}: a chamfered cell, filled teal while selected
 *
 * Below `sm` it is 44px tall.
 */
export function Tab(props: TabProps) {
    return (
        <Headless.Tab
            disabled={props.disabled}
            className={clsx(
                props.className,
                CUT.sm,
                "text-atl-mute flex min-h-11 shrink-0 cursor-pointer items-center gap-2 px-3.5 py-1.5 text-sm/5 tracking-wider whitespace-nowrap uppercase outline-none sm:min-h-0",
                "data-hover:bg-atl-wash data-hover:text-atl-ink data-active:bg-atl-wash-high data-active:text-atl-ink",
                "data-focus:bg-atl-wash-high data-focus:text-atl-cyan",
                "data-selected:bg-atl-frame data-selected:text-atl-on data-selected:data-focus:bg-atl-cyan",
                "data-disabled:cursor-default data-disabled:opacity-40",
                "*:data-[slot=icon]:size-4 *:data-[slot=icon]:shrink-0",
            )}
        >
            {props.children}
        </Headless.Tab>
    );
}

/**
 * The properties for {@link TabPanels}
 */
export type TabPanelsProps = {
    /** Additional classes */
    className?: string;
    /** One {@link TabPanel} per {@link Tab}, in the same order */
    children?: React.ReactNode;
};

/**
 * Holds the {@link TabPanel}s, only the selected one is shown
 */
export function TabPanels(props: TabPanelsProps) {
    return <Headless.TabPanels className={props.className}>{props.children}</Headless.TabPanels>;
}

/**
 * The content of one {@link Tab}
 */
export function TabPanel(props: TabPanelsProps) {
    return <Headless.TabPanel className={clsx(props.className, FOCUS)}>{props.children}</Headless.TabPanel>;
}
