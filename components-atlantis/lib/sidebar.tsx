import React from "react";
import clsx from "clsx";
import { Link, LinkProps } from "@tanstack/react-router";
import { CUT, CUT_INNER, LABEL } from "./shape.ts";

/**
 * Closes the {@link Sheet} a {@link SidebarItem} sits in, a no-op elsewhere
 */
export const SIDEBAR_CLOSE = React.createContext<() => void>(() => {});

/**
 * The navigation column: {@link SidebarHeader}, {@link SidebarBody} and {@link SidebarFooter}
 */
export function Sidebar(props: React.ComponentPropsWithoutRef<"nav">) {
    const { className, ...other } = props;
    return <nav {...other} className={clsx(className, "flex h-full min-h-0 flex-col gap-2.5")} />;
}

/**
 * The top of a {@link Sidebar}, for the app's brand
 */
export function SidebarHeader(props: React.ComponentPropsWithoutRef<"div">) {
    const { className, ...other } = props;
    return <div {...other} className={clsx(className, "border-atl-edge bg-atl-panel flex flex-col border p-2.5")} />;
}

/**
 * The scrolling middle of a {@link Sidebar}, holds the {@link SidebarSection}s
 */
export function SidebarBody(props: React.ComponentPropsWithoutRef<"div">) {
    const { className, ...other } = props;
    return (
        <div
            {...other}
            className={clsx(
                className,
                "flex flex-1 flex-col overflow-y-auto [&>[data-slot=section]+[data-slot=section]]:mt-4",
            )}
        />
    );
}

/**
 * The bottom of a {@link Sidebar}, for the account
 */
export function SidebarFooter(props: React.ComponentPropsWithoutRef<"div">) {
    const { className, ...other } = props;
    return <div {...other} className={clsx(className, "flex flex-col")} />;
}

/**
 * A grid of {@link SidebarItem}s, optionally titled with a {@link SidebarHeading}
 */
export function SidebarSection(props: React.ComponentPropsWithoutRef<"div">) {
    const { className, ...other } = props;
    return <div data-slot={"section"} {...other} className={clsx(className, "flex flex-col gap-1.5")} />;
}

/**
 * The title of a {@link SidebarSection}
 */
export function SidebarHeading(props: React.ComponentPropsWithoutRef<"h3">) {
    const { className, ...other } = props;
    return <h3 {...other} className={clsx(className, LABEL, "text-atl-mute mb-0.5")} />;
}

/**
 * Pushes everything after it to the bottom of the {@link SidebarBody}
 *
 * @returns the spacer
 */
export function SidebarSpacer() {
    return <div aria-hidden={"true"} className={"mt-6 flex-1"} />;
}

/**
 * The properties for {@link SidebarItem}
 */
export type SidebarItemProps = {
    /** The route the item leads to */
    to: LinkProps["to"];
    /** Light the item only on exactly this route, not on the routes below it */
    exact?: boolean;
    /** Additional classes */
    className?: string;
    /** An icon with `data-slot="icon"` and a {@link SidebarLabel} */
    children?: React.ReactNode;
};

/**
 * A navigation entry: a framed cell with the chamfered corner, filled teal while its route is open
 */
export function SidebarItem(props: SidebarItemProps) {
    const close = React.useContext(SIDEBAR_CLOSE);

    return (
        <Link
            to={props.to}
            activeOptions={{ exact: props.exact }}
            onClick={close}
            className={clsx(
                props.className,
                CUT.sm,
                "group bg-atl-frame hover:bg-atl-cyan focus-visible:bg-atl-cyan flex p-px outline-none",
            )}
        >
            {({ isActive }: { /** Whether the link's route is open */ isActive: boolean }) => (
                <span
                    className={clsx(
                        CUT_INNER.sm,
                        isActive ? "bg-atl-frame text-atl-on" : "bg-atl-wash text-atl-ink group-hover:bg-atl-wash-high",
                        "group-active:bg-atl-wash-high flex min-h-[2.625rem] grow items-center gap-2.5 px-2.5 py-1.5 text-sm/5 tracking-wider uppercase transition duration-150 sm:min-h-0",
                        "*:data-[slot=icon]:size-4 *:data-[slot=icon]:shrink-0",
                    )}
                >
                    {props.children}
                </span>
            )}
        </Link>
    );
}

/**
 * The text of a {@link SidebarItem}
 */
export function SidebarLabel(props: React.ComponentPropsWithoutRef<"span">) {
    const { className, ...other } = props;
    return <span {...other} className={clsx(className, "truncate")} />;
}
