import React from "react";
import clsx from "clsx";
import * as Headless from "@headlessui/react";
import { Link } from "../base/link.tsx";
import type {
    DropdownDescriptionProps,
    DropdownDividerProps,
    DropdownHeadingProps,
    DropdownItemProps,
    DropdownLabelProps,
    DropdownMenuProps,
    DropdownSectionProps,
    DropdownShortcutProps,
} from "../base/dropdown.tsx";
import { CUT, CUT_INNER, LABEL } from "./shape.ts";

/** The gap to the button and the margin to the screen's edges of every {@link DropdownMenu} */
const ANCHOR_SPACING = { gap: 6, padding: 8 };

/**
 * Where a {@link DropdownMenu} opens: `bottom start` with the console's spacing unless told otherwise
 *
 * @param anchor the anchor the caller asked for
 * @returns the anchor with the spacing filled in
 */
function anchorOf(anchor: DropdownMenuProps["anchor"]): DropdownMenuProps["anchor"] {
    if (anchor === undefined) return { to: "bottom start", ...ANCHOR_SPACING };
    if (typeof anchor === "string") return { to: anchor, ...ANCHOR_SPACING };
    return { ...ANCHOR_SPACING, ...anchor };
}

/**
 * The chamfered popup of a dropdown, at most two thirds of a phone's screen tall
 *
 * On phones too it opens anchored to its button, not as a sheet. The classes go to the content
 * inside the frame.
 */
export function DropdownMenu(props: DropdownMenuProps) {
    const { anchor, className, children, ...other } = props;
    return (
        <Headless.MenuItems
            {...other}
            transition={true}
            anchor={anchorOf(anchor)}
            className={clsx(
                CUT.md,
                "bg-atl-frame z-50 flex min-w-48 p-px outline-none select-none [--anchor-max-height:66vh] sm:[--anchor-max-height:24rem]",
                "drop-shadow-[0_0_12px_rgb(63_158_163/0.35)] transition duration-100 ease-out data-closed:-translate-y-1 data-closed:opacity-0",
            )}
        >
            {(bag) => (
                <div
                    className={clsx(
                        className,
                        CUT_INNER.md,
                        "bg-atl-void flex grow flex-col gap-0.5 overflow-y-auto overscroll-contain p-1",
                    )}
                >
                    {typeof children === "function" ? children(bag) : children}
                </div>
            )}
        </Headless.MenuItems>
    );
}

/**
 * One entry of a {@link DropdownMenu}: a router link with `href`, a button otherwise; `danger`
 * marks it red
 *
 * Below `sm` it is 48px tall, a finger's target with room between neighbours.
 */
export function DropdownItem(props: DropdownItemProps) {
    const { className, danger, ...other } = props;
    const classes = clsx(
        className,
        "flex min-w-0 cursor-pointer items-center gap-2.5 px-3 py-3 text-left text-base/6 outline-none sm:py-1.5 sm:text-sm/6",
        "*:data-[slot=icon]:size-4 *:data-[slot=icon]:shrink-0 *:data-[slot=avatar]:size-5",
        danger
            ? "text-atl-alert *:data-[slot=icon]:text-atl-alert data-focus:bg-atl-alert-wash"
            : "text-atl-ink *:data-[slot=icon]:text-atl-mute data-focus:bg-atl-wash-high data-focus:*:data-[slot=icon]:text-atl-cyan",
        "data-disabled:cursor-default data-disabled:opacity-50",
    );

    return "href" in other ? (
        <Headless.MenuItem as={Link} {...other} className={classes} />
    ) : (
        <Headless.MenuItem as={"button"} type={"button"} {...other} className={classes} />
    );
}

/**
 * A block of content atop a {@link DropdownMenu} that is not an item, e.g. the signed in account
 */
export function DropdownHeader(props: React.ComponentPropsWithoutRef<"div">) {
    const { className, ...other } = props;
    return <div {...other} className={clsx(className, "text-atl-ink px-3 pt-2.5 pb-1 text-sm/6")} />;
}

/**
 * Items of a {@link DropdownMenu} that belong together
 */
export function DropdownSection(props: DropdownSectionProps) {
    const { className, ...other } = props;
    return <Headless.MenuSection {...other} className={clsx(className, "flex flex-col gap-0.5")} />;
}

/**
 * The title of a {@link DropdownSection}
 */
export function DropdownHeading(props: DropdownHeadingProps) {
    const { className, ...other } = props;
    return <Headless.MenuHeading {...other} className={clsx(className, LABEL, "text-atl-mute px-3 pt-2 pb-1")} />;
}

/**
 * A teal line between parts of a {@link DropdownMenu}
 */
export function DropdownDivider(props: DropdownDividerProps) {
    const { className, ...other } = props;
    return <Headless.MenuSeparator {...other} className={clsx(className, "bg-atl-edge mx-2 my-1 h-px")} />;
}

/**
 * The name of a {@link DropdownItem}
 */
export function DropdownLabel(props: DropdownLabelProps) {
    const { className, ...other } = props;
    return <Headless.Label {...other} data-slot={"label"} className={clsx(className, "truncate")} />;
}

/**
 * Detail after a {@link DropdownLabel}
 */
export function DropdownDescription(props: DropdownDescriptionProps) {
    const { className, ...other } = props;
    return (
        <Headless.Description
            data-slot={"description"}
            {...other}
            className={clsx(className, "text-atl-mute ml-auto truncate pl-3")}
        />
    );
}

/**
 * The keyboard shortcut of a {@link DropdownItem}, at its right edge
 */
export function DropdownShortcut(props: DropdownShortcutProps) {
    const { keys, className, ...other } = props;
    return (
        <Headless.Description
            as={"kbd"}
            {...other}
            className={clsx(className, "text-atl-mute ml-auto flex gap-1 pl-3 text-xs/6 tracking-wider uppercase")}
        >
            {(Array.isArray(keys) ? keys : keys.split("")).map((key, index) => (
                <kbd key={index} className={"min-w-[2ch] text-center"}>
                    {key}
                </kbd>
            ))}
        </Headless.Description>
    );
}
