import React from "react";
import clsx from "clsx";
import * as Headless from "@headlessui/react";
import { Link } from "../base/link.tsx";
import type { SidebarItemProps } from "../base/sidebar.tsx";
import { CUT, CUT_INNER, LABEL } from "./shape.ts";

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
    return (
        <div
            {...other}
            className={clsx(
                className,
                "border-atl-edge bg-atl-panel flex flex-col border p-2.5 empty:hidden [&>[data-slot=section]+[data-slot=section]]:mt-2.5",
            )}
        />
    );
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
    return (
        <div
            {...other}
            className={clsx(className, "flex flex-col [&>[data-slot=section]+[data-slot=section]]:mt-2.5")}
        />
    );
}

/**
 * A grid of {@link SidebarItem}s, optionally titled with a {@link SidebarHeading}
 */
export function SidebarSection(props: React.ComponentPropsWithoutRef<"div">) {
    const { className, ...other } = props;
    return <div {...other} data-slot={"section"} className={clsx(className, "flex flex-col gap-1.5")} />;
}

/**
 * A teal line between parts of a {@link Sidebar}
 */
export function SidebarDivider(props: React.ComponentPropsWithoutRef<"hr">) {
    const { className, ...other } = props;
    return <hr {...other} className={clsx(className, "border-atl-edge my-3 border-t")} />;
}

/**
 * Pushes everything after it to the bottom of the {@link SidebarBody}
 */
export function SidebarSpacer(props: React.ComponentPropsWithoutRef<"div">) {
    const { className, ...other } = props;
    return <div aria-hidden={"true"} {...other} className={clsx(className, "mt-6 flex-1")} />;
}

/**
 * The title of a {@link SidebarSection}
 */
export function SidebarHeading(props: React.ComponentPropsWithoutRef<"h3">) {
    const { className, ...other } = props;
    return <h3 {...other} className={clsx(className, LABEL, "text-atl-mute mb-0.5")} />;
}

/** The frame of a {@link SidebarItem} */
const FRAME = clsx(
    CUT.sm,
    "group bg-atl-frame data-hover:bg-atl-cyan data-focus:bg-atl-cyan flex w-full p-px outline-none",
);

/**
 * The properties for {@link Cell}
 */
type CellProps = {
    /** Whether the item is filled teal */
    lit: boolean;
    /** The icon and the label */
    children?: React.ReactNode;
};

/**
 * The inside of a {@link SidebarItem}'s frame
 */
function Cell(props: CellProps) {
    return (
        <span
            className={clsx(
                CUT_INNER.sm,
                props.lit ? "bg-atl-frame text-atl-on" : "bg-atl-wash text-atl-ink group-data-hover:bg-atl-wash-high",
                "group-data-active:bg-atl-wash-high flex min-h-[2.625rem] grow items-center gap-2.5 px-2.5 py-1.5 text-left text-sm/5 tracking-wider uppercase transition duration-150 sm:min-h-0",
                "*:data-[slot=avatar]:size-5 *:data-[slot=icon]:size-4 *:data-[slot=icon]:shrink-0",
                "*:last:data-[slot=icon]:ml-auto",
            )}
        >
            {props.children}
        </span>
    );
}

/**
 * A navigation entry: a framed cell with the chamfered corner, filled teal while its route is
 * open or it is `current`; a button without `href`
 *
 * Tapped inside a `Sheet` or another dialog, it closes it.
 *
 * @param props the properties of the item
 * @param ref the link or button
 * @returns the item
 */
export const SidebarItem = React.forwardRef(function SidebarItem(
    props: SidebarItemProps,
    ref: React.ForwardedRef<HTMLAnchorElement | HTMLButtonElement>,
) {
    const { current, className, children, ...other } = props;

    return (
        <span className={clsx(className, "relative flex")}>
            {"href" in other ? (
                <Headless.CloseButton
                    as={Link}
                    {...other}
                    className={FRAME}
                    data-current={current ? "true" : undefined}
                    ref={ref}
                    render={({ isActive }: { /** Whether the link matches the current route */ isActive: boolean }) => (
                        <Cell lit={isActive || !!current}>{children}</Cell>
                    )}
                />
            ) : (
                <Headless.Button
                    {...other}
                    className={clsx(FRAME, "cursor-pointer")}
                    data-current={current ? "true" : undefined}
                    ref={ref}
                >
                    <Cell lit={!!current}>{children}</Cell>
                </Headless.Button>
            )}
        </span>
    );
});

/**
 * The text of a {@link SidebarItem}
 */
export function SidebarLabel(props: React.ComponentPropsWithoutRef<"span">) {
    const { className, ...other } = props;
    return <span {...other} className={clsx(className, "truncate")} />;
}
