import clsx from "clsx";
import { Link } from "../base/link.tsx";
import type { LocalTabProps, TabLayoutProps, TabProps } from "../base/tab-menu.tsx";
import { CUT, FOCUS } from "./shape.ts";

/** A tab's chamfered cell, filled teal while its route is open or it is `data-selected` */
const CELL = clsx(
    CUT.sm,
    FOCUS,
    "flex min-h-11 shrink-0 cursor-pointer items-center gap-2 px-3.5 py-1.5 text-sm/5 tracking-wider whitespace-nowrap text-atl-mute uppercase sm:min-h-0",
    "hover:bg-atl-wash hover:text-atl-ink active:bg-atl-wash-high active:text-atl-ink",
    "data-selected:bg-atl-frame data-selected:text-atl-on data-[status=active]:bg-atl-frame data-[status=active]:text-atl-on",
    "*:data-[slot=icon]:size-4 *:data-[slot=icon]:shrink-0",
);

/**
 * A row of tabs that lead to routes, on a teal line; it scrolls sideways when the tabs do not fit
 */
export function TabMenu(props: TabLayoutProps) {
    return (
        <nav
            className={
                "border-atl-line flex [scrollbar-width:none] gap-1 overflow-x-auto overscroll-x-contain border-b [&::-webkit-scrollbar]:hidden"
            }
        >
            {props.children}
        </nav>
    );
}

/**
 * A tab of a {@link TabMenu} that leads to a route, filled teal while the route is open
 */
export function Tab(props: TabProps) {
    return <Link {...props} className={CELL} />;
}

/**
 * A tab of a {@link TabMenu} that switches a view inside the page, filled teal while `active`
 */
export function LocalTab(props: LocalTabProps) {
    return (
        <li data-selected={props.active ? "true" : undefined} className={CELL} onClick={props.onClick}>
            {props.children}
        </li>
    );
}
