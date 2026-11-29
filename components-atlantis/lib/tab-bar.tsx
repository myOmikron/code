import React from "react";
import clsx from "clsx";
import { Link, LinkProps } from "@tanstack/react-router";
import { Ring } from "./ring.tsx";
import { CUT } from "./shape.ts";

/**
 * The bottom navigation on small screens: three to five destinations in thumb reach, above the
 * bottom edge of the {@link ScreenFrame}, hidden from the `lg` breakpoint on where the sidebar
 * takes over
 */
export function TabBar(props: React.ComponentPropsWithoutRef<"nav">) {
    const { className, ...other } = props;
    return (
        <nav
            {...other}
            className={clsx(
                className,
                "border-atl-edge bg-atl-void/95 fixed inset-x-0 bottom-0 z-30 grid auto-cols-fr grid-flow-col gap-1 border-t px-3 pt-2 backdrop-blur-md lg:hidden",
                "pb-[calc(env(safe-area-inset-bottom)+1rem)]",
            )}
        />
    );
}

const ITEM = clsx(
    CUT.sm,
    "relative flex min-h-14 min-w-0 flex-col items-center justify-end gap-1 px-0.5 pb-1.5 outline-none transition duration-150",
    "text-[0.625rem]/3 tracking-wider text-atl-mute uppercase",
    "active:bg-atl-wash-high focus-visible:bg-atl-wash-high",
    "*:data-[slot=icon]:size-6 *:data-[slot=icon]:shrink-0",
);

const ITEM_ACTIVE = "bg-atl-frame text-atl-on";

/**
 * The properties for {@link Name}
 */
type NameProps = {
    /** The name */
    children?: React.ReactNode;
};

/**
 * The tab's name: one line, cut off with an ellipsis rather than running into the next tab
 */
function Name(props: NameProps) {
    return <span className={"max-w-full truncate"}>{props.children}</span>;
}

/**
 * The properties for {@link TabBarItem}
 */
export type TabBarItemProps = {
    /** The route the tab leads to */
    to: LinkProps["to"];
    /** Light the tab only on exactly this route, not on the routes below it */
    exact?: boolean;
    /** The tab's icon, with `data-slot="icon"` */
    icon: React.ReactNode;
    /** The tab's short name, one word */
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
            {props.icon}
            <Name>{props.children}</Name>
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
    /** The tab's icon, with `data-slot="icon"` */
    icon: React.ReactNode;
    /** The tab's short name, one word */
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
            {props.icon}
            <Name>{props.children}</Name>
        </button>
    );
}

/**
 * The properties for {@link TabBarGate}
 */
export type TabBarGateProps = {
    /** The route the gate leads to */
    to: LinkProps["to"];
    /** The tab's short name, one word */
    children?: React.ReactNode;
};

/**
 * The centre tab of the {@link TabBar}: a gate ring rising above the bar, its chevrons lit while
 * its route is open; the name sits on the same line as the other tabs'
 */
export function TabBarGate(props: TabBarGateProps) {
    return (
        <Link to={props.to} className={clsx(ITEM, "group overflow-visible [clip-path:none]")}>
            {({ isActive }: { /** Whether the gate's route is open */ isActive: boolean }) => (
                <>
                    <Ring
                        chevrons={isActive ? 9 : 2}
                        className={clsx(
                            "absolute -top-7 left-1/2 size-16 -translate-x-1/2 transition duration-150 group-active:scale-95",
                            isActive && "drop-shadow-[0_0_10px_rgb(159_243_240/0.7)]",
                        )}
                    />
                    <span aria-hidden={"true"} className={"size-6"} />
                    <Name>
                        <span className={isActive ? "text-atl-ink" : undefined}>{props.children}</span>
                    </Name>
                </>
            )}
        </Link>
    );
}
