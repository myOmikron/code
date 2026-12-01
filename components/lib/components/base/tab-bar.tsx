import type React from "react";
import clsx from "clsx";
import { Link as RouterLink } from "@tanstack/react-router";
import type { LinkProps } from "./link";

/**
 * The bottom navigation on small screens: three to five destinations in thumb reach, hidden from
 * the `lg` breakpoint on where the sidebar takes over
 *
 * Hand it to `SidebarLayout` as `tabBar`.
 *
 * @example
 * ```tsx
 * <TabBar>
 *     <TabBarItem href={"/"} exact={true} icon={<HomeIcon data-slot={"icon"} />}>Home</TabBarItem>
 *     <TabBarGate href={"/voice"}>Voice</TabBarGate>
 *     <TabBarButton onClick={openMore} icon={<EllipsisHorizontalIcon data-slot={"icon"} />}>More</TabBarButton>
 * </TabBar>
 * ```
 */
export function TabBar(props: React.ComponentPropsWithoutRef<"nav">) {
    const { className, ...other } = props;
    return (
        <nav
            {...other}
            className={clsx(
                className,
                "fixed inset-x-0 bottom-0 z-30 grid auto-cols-fr grid-flow-col gap-1 border-t border-zinc-950/5 bg-white/90 px-3 pt-1.5 backdrop-blur-xl lg:hidden dark:border-white/10 dark:bg-zinc-900/90",
                "pb-[calc(env(safe-area-inset-bottom)+0.5rem)]",
            )}
        />
    );
}

const ITEM = clsx(
    "relative flex min-h-14 min-w-0 flex-col items-center justify-end gap-1 rounded-lg px-0.5 pb-1.5 outline-none transition duration-150",
    "text-[0.6875rem]/3 font-medium text-zinc-500 dark:text-zinc-400",
    "active:bg-zinc-950/5 focus-visible:bg-zinc-950/5 dark:active:bg-white/5 dark:focus-visible:bg-white/5",
    "aria-[current=page]:text-zinc-950 data-current:text-zinc-950 dark:aria-[current=page]:text-white dark:data-current:text-white",
    "*:data-[slot=icon]:size-6 *:data-[slot=icon]:shrink-0",
);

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
    return <span className="max-w-full truncate">{props.children}</span>;
}

/**
 * The properties for {@link TabBarItem}
 */
export type TabBarItemProps = {
    /** The route the tab leads to */
    href: LinkProps["href"];
    /** Light the tab only on exactly this route, not on the routes below it */
    exact?: boolean;
    /** The tab's icon, with `data-slot="icon"` */
    icon: React.ReactNode;
    /** The tab's short name, one word */
    children?: React.ReactNode;
};

/**
 * One destination of the {@link TabBar}, highlighted while its route is open
 */
export function TabBarItem(props: TabBarItemProps) {
    return (
        <RouterLink
            to={props.href}
            preload="intent"
            activeOptions={{ exact: props.exact }}
            activeProps={{ "aria-current": "page" }}
            className={ITEM}
        >
            {props.icon}
            <Name>{props.children}</Name>
        </RouterLink>
    );
}

/**
 * The properties for {@link TabBarButton}
 */
export type TabBarButtonProps = {
    /** Open whatever the tab stands for, usually a `Sheet` with the remaining destinations */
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
            type="button"
            onClick={props.onClick}
            aria-haspopup="dialog"
            data-current={props.current ? "true" : undefined}
            className={clsx(ITEM, "cursor-pointer")}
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
    /** The route the tab leads to */
    href: LinkProps["href"];
    /** Light the tab only on exactly this route, not on the routes below it */
    exact?: boolean;
    /** The icon in the raised circle, with `data-slot="icon"`; the Atlantis look draws the gate ring instead */
    icon?: React.ReactNode;
    /** The tab's short name, one word */
    children?: React.ReactNode;
};

/**
 * The centre tab of the {@link TabBar}: a circle rising above the bar, filled darker while its
 * route is open; the name sits on the same line as the other tabs'
 */
export function TabBarGate(props: TabBarGateProps) {
    return (
        <RouterLink
            to={props.href}
            preload="intent"
            activeOptions={{ exact: props.exact }}
            activeProps={{ "aria-current": "page" }}
            className={clsx(ITEM, "group")}
        >
            {({ isActive }: { /** Whether the tab's route is open */ isActive: boolean }) => (
                <>
                    <span
                        className={clsx(
                            "absolute -top-6 left-1/2 flex size-14 -translate-x-1/2 items-center justify-center rounded-full shadow-lg ring-4 ring-white transition duration-150 group-active:scale-95 dark:ring-zinc-900",
                            "*:data-[slot=icon]:size-6",
                            isActive
                                ? "bg-zinc-950 text-white dark:bg-white dark:text-zinc-950"
                                : "bg-zinc-700 text-white dark:bg-zinc-600 dark:text-white",
                        )}
                    >
                        {props.icon ?? (
                            <span aria-hidden="true" className="size-6 rounded-full border-[3px] border-current" />
                        )}
                    </span>
                    <span aria-hidden="true" className="size-6" />
                    <Name>{props.children}</Name>
                </>
            )}
        </RouterLink>
    );
}
