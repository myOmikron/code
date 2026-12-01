import React from "react";
import clsx from "clsx";
import * as Headless from "@headlessui/react";
import { Link } from "../base/link.tsx";
import { TouchTarget } from "../base/button.tsx";
import type { NavbarItemProps } from "../base/navbar.tsx";
import { FOCUS } from "./shape.ts";

/**
 * A row of navigation in the top bar: {@link NavbarSection}s, {@link NavbarSpacer}s and
 * {@link NavbarDivider}s
 */
export function Navbar(props: React.ComponentPropsWithoutRef<"nav">) {
    const { className, ...other } = props;
    return <nav {...other} className={clsx(className, "flex flex-1 items-center gap-4 py-2.5")} />;
}

/**
 * A short teal line upright between parts of a {@link Navbar}
 */
export function NavbarDivider(props: React.ComponentPropsWithoutRef<"div">) {
    const { className, ...other } = props;
    return <div aria-hidden={"true"} {...other} className={clsx(className, "bg-atl-edge h-6 w-px")} />;
}

/**
 * {@link NavbarItem}s that belong together
 */
export function NavbarSection(props: React.ComponentPropsWithoutRef<"div">) {
    const { className, ...other } = props;
    return <div {...other} className={clsx(className, "flex items-center gap-2")} />;
}

/**
 * Pushes everything after it to the right edge of the {@link Navbar}
 */
export function NavbarSpacer(props: React.ComponentPropsWithoutRef<"div">) {
    const { className, ...other } = props;
    return <div aria-hidden={"true"} {...other} className={clsx(className, "-ml-4 flex-1")} />;
}

/** Every {@link NavbarItem}, whether link or button */
const ITEM = clsx(
    FOCUS,
    "relative flex min-w-0 items-center gap-2.5 px-2.5 py-2 text-left font-atl text-sm/5 tracking-wider text-atl-ink uppercase transition duration-150",
    "*:data-[slot=icon]:size-5 *:data-[slot=icon]:shrink-0 *:data-[slot=icon]:text-atl-mute",
    "*:data-[slot=avatar]:-m-0.5 *:data-[slot=avatar]:size-6",
    "data-hover:bg-atl-wash data-hover:*:data-[slot=icon]:text-atl-cyan",
    "data-active:bg-atl-wash-high data-active:*:data-[slot=icon]:text-atl-cyan",
    "data-current:*:data-[slot=icon]:text-atl-cyan",
);

/**
 * The teal bar under the item whose route is open
 *
 * @returns the bar
 */
function Indicator() {
    return <span aria-hidden={"true"} className={"bg-atl-frame absolute inset-x-2 -bottom-2.5 h-0.5"} />;
}

/**
 * An entry of a {@link NavbarSection}: a router link with `href`, lit by a teal bar below while its
 * route is open or it is `current`; a button otherwise
 *
 * @param props the properties of the item
 * @param ref the link or button
 * @returns the item
 */
export const NavbarItem = React.forwardRef(function NavbarItem(
    props: NavbarItemProps,
    ref: React.ForwardedRef<HTMLButtonElement>,
) {
    const { current, className, children, ...other } = props;

    return (
        <span className={clsx(className, "relative")}>
            {"href" in other ? (
                <Link
                    {...other}
                    className={ITEM}
                    data-current={current ? "true" : undefined}
                    ref={ref as React.ForwardedRef<HTMLAnchorElement>}
                    render={({ isActive }: { /** Whether the link matches the current route */ isActive: boolean }) => (
                        <>
                            {(isActive || current) && <Indicator />}
                            <TouchTarget>{children}</TouchTarget>
                        </>
                    )}
                />
            ) : (
                <Headless.Button
                    {...other}
                    className={clsx(ITEM, "cursor-pointer")}
                    data-current={current ? "true" : undefined}
                    ref={ref}
                >
                    {current && <Indicator />}
                    <TouchTarget>{children}</TouchTarget>
                </Headless.Button>
            )}
        </span>
    );
});

/**
 * The text of a {@link NavbarItem}
 */
export function NavbarLabel(props: React.ComponentPropsWithoutRef<"span">) {
    const { className, ...other } = props;
    return <span {...other} className={clsx(className, "truncate")} />;
}
