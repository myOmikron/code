import React from "react";
import clsx from "clsx";
import { Link, LinkProps } from "@tanstack/react-router";
import { CUT, LABEL } from "./shape.ts";

/**
 * The bottom navigation on small screens: three to five destinations in thumb reach, above the
 * home indicator, and hidden from the `lg` breakpoint on where the sidebar takes over
 */
export function TabBar(props: React.ComponentPropsWithoutRef<"nav">) {
    const { className, ...other } = props;
    return (
        <nav
            {...other}
            className={clsx(
                className,
                "border-atl-frame bg-atl-void/95 fixed inset-x-0 bottom-0 z-20 grid auto-cols-fr grid-flow-col gap-1 border-t-[3px] px-2 pt-1.5 backdrop-blur-md lg:hidden",
                "pb-[max(0.375rem,env(safe-area-inset-bottom))]",
                "before:bg-atl-cyan before:absolute before:-top-[3px] before:left-1/2 before:h-[3px] before:w-1/3 before:-translate-x-1/2",
            )}
        />
    );
}

const ITEM = clsx(
    LABEL,
    CUT.sm,
    "flex min-h-14 flex-col items-center justify-center gap-1 px-1 text-[0.5rem] text-atl-mute outline-none transition duration-150",
    "active:bg-atl-wash-high focus-visible:bg-atl-wash-high",
    "*:data-[slot=icon]:size-6 *:data-[slot=icon]:shrink-0",
);

const ITEM_ACTIVE = "bg-atl-frame text-atl-on shadow-[0_0_14px_-4px_rgb(159_243_240/0.8)]";

/**
 * The properties for {@link TabBarItem}
 */
export type TabBarItemProps = {
    /** The route the tab leads to */
    to: LinkProps["to"];
    /** Light the tab only on exactly this route, not on the routes below it */
    exact?: boolean;
    /** An icon with `data-slot="icon"` and the tab's short name */
    children?: React.ReactNode;
};

/**
 * One destination of the {@link TabBar}, filled teal while its route is open
 */
export function TabBarItem(props: TabBarItemProps) {
    return (
        <Link
            to={props.to}
            activeOptions={{ exact: props.exact }}
            className={ITEM}
            activeProps={{ "aria-current": "page", className: ITEM_ACTIVE }}
        >
            {props.children}
        </Link>
    );
}

/**
 * The properties for {@link TabBarButton}
 */
export type TabBarButtonProps = {
    /** Open whatever the tab stands for, usually a {@link Sheet} with the remaining destinations */
    onClick: () => void;
    /** Show the tab as lit, while its sheet is open or one of its destinations is */
    current?: boolean;
    /** An icon with `data-slot="icon"` and the tab's short name */
    children?: React.ReactNode;
};

/**
 * A tab of the {@link TabBar} that acts instead of navigating, the "More" tab
 */
export function TabBarButton(props: TabBarButtonProps) {
    return (
        <button
            type={"button"}
            onClick={props.onClick}
            aria-haspopup={"dialog"}
            className={clsx(ITEM, props.current && ITEM_ACTIVE, "cursor-pointer")}
        >
            {props.children}
        </button>
    );
}
