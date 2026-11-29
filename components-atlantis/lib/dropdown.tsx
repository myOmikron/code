import React from "react";
import clsx from "clsx";
import * as Headless from "@headlessui/react";
import { Link as RouterLink, type LinkProps as RouterLinkProps } from "@tanstack/react-router";
import { Button, type ButtonProps } from "./button.tsx";
import { CUT, CUT_INNER, LABEL } from "./shape.ts";

/**
 * The properties for {@link Dropdown}
 */
export type DropdownProps = {
    /** A {@link DropdownButton} and its {@link DropdownMenu} */
    children?: React.ReactNode;
};

/**
 * A menu of actions behind a button
 *
 * On phones too it opens anchored to its button, not as a sheet.
 */
export function Dropdown(props: DropdownProps) {
    return <Headless.Menu>{props.children}</Headless.Menu>;
}

/**
 * The properties for {@link DropdownButton}
 */
export type DropdownButtonProps = ButtonProps;

/**
 * The {@link Button} that opens a {@link Dropdown}, it takes every property of a {@link Button}
 */
export function DropdownButton(props: DropdownButtonProps) {
    return <Headless.MenuButton as={Button} {...props} />;
}

/**
 * The properties for {@link DropdownMenu}
 */
export type DropdownMenuProps = {
    /** Where the menu opens relative to its button, `bottom start` by default */
    anchor?: "bottom start" | "bottom end" | "top start" | "top end";
    /** Additional classes for the menu's content */
    className?: string;
    /** {@link DropdownItem}s, {@link DropdownSection}s and {@link DropdownDivider}s */
    children?: React.ReactNode;
};

/**
 * The chamfered popup of a {@link Dropdown}, at most two thirds of a phone's screen tall
 */
export function DropdownMenu(props: DropdownMenuProps) {
    return (
        <Headless.MenuItems
            transition={true}
            anchor={{ to: props.anchor ?? "bottom start", gap: 6, padding: 8 }}
            className={clsx(
                CUT.md,
                "bg-atl-frame z-50 flex min-w-48 p-px outline-none select-none [--anchor-max-height:66vh] sm:[--anchor-max-height:24rem]",
                "drop-shadow-[0_0_12px_rgb(63_158_163/0.35)] transition duration-100 ease-out data-closed:-translate-y-1 data-closed:opacity-0",
            )}
        >
            <div
                className={clsx(
                    props.className,
                    CUT_INNER.md,
                    "bg-atl-void flex grow flex-col gap-0.5 overflow-y-auto overscroll-contain p-1",
                )}
            >
                {props.children}
            </div>
        </Headless.MenuItems>
    );
}

/**
 * The properties for {@link DropdownItem}
 */
export type DropdownItemProps = {
    /** Mark the item red, for an action that destroys or ends something */
    danger?: boolean;
    /** Refuse choosing this item */
    disabled?: boolean;
    /** Additional classes */
    className?: string;
    /** A {@link DropdownLabel}, optionally led by an icon and followed by a {@link DropdownDescription} */
    children?: React.ReactNode;
} & (
    | {
          /** The route the item leads to */
          href: RouterLinkProps["to"];
          /** The route's parameters */
          params?: RouterLinkProps["params"];
          /** Not available on a link */
          onClick?: never;
      }
    | {
          /** Not set on a button */
          href?: never;
          /** Not available on a button */
          params?: never;
          /** Called when the item is chosen */
          onClick?: () => void;
      }
);

/**
 * One entry of a {@link DropdownMenu}: a router link with `href`, a button otherwise
 *
 * Below `sm` it is 48px tall, a finger's target with room between neighbours.
 */
export function DropdownItem(props: DropdownItemProps) {
    const className = clsx(
        props.className,
        "flex min-w-0 cursor-pointer items-center gap-2.5 px-3 py-3 text-left text-base/6 outline-none sm:py-1.5 sm:text-sm/6",
        "*:data-[slot=icon]:size-4 *:data-[slot=icon]:shrink-0",
        props.danger
            ? "text-atl-alert *:data-[slot=icon]:text-atl-alert data-focus:bg-atl-alert-wash"
            : "text-atl-ink *:data-[slot=icon]:text-atl-mute data-focus:bg-atl-wash-high data-focus:*:data-[slot=icon]:text-atl-cyan",
        "data-disabled:cursor-default data-disabled:opacity-50",
    );

    return (
        <Headless.MenuItem disabled={props.disabled}>
            {props.href !== undefined ? (
                <RouterLink to={props.href} params={props.params} className={className}>
                    {props.children}
                </RouterLink>
            ) : (
                <button type={"button"} onClick={props.onClick} className={className}>
                    {props.children}
                </button>
            )}
        </Headless.MenuItem>
    );
}

/**
 * The name of a {@link DropdownItem}
 */
export function DropdownLabel(props: React.ComponentPropsWithoutRef<"span">) {
    const { className, ...other } = props;
    return <span {...other} className={clsx(className, "truncate")} />;
}

/**
 * Detail after a {@link DropdownLabel}
 */
export function DropdownDescription(props: React.ComponentPropsWithoutRef<"span">) {
    const { className, ...other } = props;
    return <span {...other} className={clsx(className, "text-atl-mute ml-auto truncate pl-3")} />;
}

/**
 * The properties for {@link DropdownSection}
 */
export type DropdownSectionProps = {
    /** Additional classes */
    className?: string;
    /** A {@link DropdownHeading} and the section's {@link DropdownItem}s */
    children?: React.ReactNode;
};

/**
 * Items of a {@link DropdownMenu} that belong together
 */
export function DropdownSection(props: DropdownSectionProps) {
    return (
        <Headless.MenuSection className={clsx(props.className, "flex flex-col gap-0.5")}>
            {props.children}
        </Headless.MenuSection>
    );
}

/**
 * The title of a {@link DropdownSection}
 */
export function DropdownHeading(props: DropdownSectionProps) {
    return (
        <Headless.MenuHeading className={clsx(props.className, LABEL, "text-atl-mute px-3 pt-2 pb-1")}>
            {props.children}
        </Headless.MenuHeading>
    );
}

/**
 * The properties for {@link DropdownDivider}
 */
export type DropdownDividerProps = {
    /** Additional classes */
    className?: string;
};

/**
 * A teal line between parts of a {@link DropdownMenu}
 */
export function DropdownDivider(props: DropdownDividerProps) {
    return <Headless.MenuSeparator className={clsx(props.className, "bg-atl-edge mx-2 my-1 h-px")} />;
}
