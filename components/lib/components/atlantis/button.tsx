import React from "react";
import clsx from "clsx";
import * as Headless from "@headlessui/react";
import { CUT, CUT_INNER } from "./shape.ts";
import { Ring } from "./ring.tsx";

/**
 * How prominent a {@link Button} is
 *
 * - `primary`: the one action a view is about, filled teal
 * - `secondary`: a teal frame beside it
 * - `plain`: no frame, for actions that should recede
 * - `danger`: destroys or ends something, framed red
 */
export type ButtonVariant = "primary" | "secondary" | "plain" | "danger";

/**
 * The properties for {@link Button}
 */
export type ButtonProps = {
    /** How prominent the button is, `secondary` by default */
    variant?: ButtonVariant;
    /** Show the gate ring and block clicks until the action is done */
    loading?: boolean;
    /** Additional classes */
    className?: string;
    /** The label, an icon in it carries `data-slot="icon"` */
    children?: React.ReactNode;
    /** The button element */
    ref?: React.Ref<HTMLButtonElement>;
} & Omit<Headless.ButtonProps, "className" | "children">;

/**
 * The frame and fill of one {@link ButtonVariant}
 */
type Look = {
    /** The frame, on the button itself */
    line: string;
    /** The fill and text, on the inner layer */
    fill: string;
};

const VARIANTS: Record<ButtonVariant, Look> = {
    primary: {
        line: "bg-atl-frame data-hover:bg-atl-cyan",
        fill: "bg-atl-frame text-atl-on group-data-hover:bg-atl-cyan group-data-active:bg-atl-cyan",
    },
    secondary: {
        line: "bg-atl-frame data-hover:bg-atl-cyan",
        fill: "bg-atl-wash text-atl-ink group-data-hover:bg-atl-wash-high group-data-active:bg-atl-wash-high",
    },
    plain: {
        line: "bg-transparent",
        fill: "text-atl-mute group-data-hover:bg-atl-wash group-data-hover:text-atl-ink group-data-active:bg-atl-wash group-data-active:text-atl-ink",
    },
    danger: {
        line: "bg-atl-alert",
        fill: "bg-atl-void text-atl-alert group-data-hover:bg-atl-alert-wash group-data-active:bg-atl-alert-wash",
    },
};

/**
 * The classes of the frame of a console button, on the button itself
 *
 * @param variant how prominent the button is
 * @returns the classes
 */
export function buttonFrameClasses(variant: ButtonVariant): string {
    return clsx(
        CUT.sm,
        VARIANTS[variant].line,
        "group data-focus:bg-atl-cyan relative inline-flex cursor-pointer p-px outline-none",
        "data-disabled:cursor-default data-disabled:opacity-40",
    );
}

/**
 * The classes of the fill of a console button, on the layer inside the frame
 *
 * @param variant how prominent the button is
 * @returns the classes
 */
export function buttonFillClasses(variant: ButtonVariant): string {
    return clsx(
        CUT_INNER.sm,
        VARIANTS[variant].fill,
        "flex min-h-[2.625rem] grow items-center justify-center gap-2 px-3.5 py-1.5 text-sm/5 tracking-wider uppercase transition duration-150 sm:min-h-0",
        "*:data-[slot=icon]:size-4 *:data-[slot=icon]:shrink-0",
    );
}

/**
 * A console button with the chamfered corner
 *
 * Focus lights the frame cyan; an outline would be cut off by the chamfer. On small screens it is
 * at least 44px tall, a finger's target.
 */
export function Button(props: ButtonProps) {
    const { variant = "secondary", loading, disabled, className, children, ...other } = props;

    return (
        <Headless.Button
            {...other}
            disabled={disabled || loading}
            data-loading={loading ? "" : undefined}
            className={clsx(className, buttonFrameClasses(variant))}
        >
            <span className={buttonFillClasses(variant)}>
                {loading && <Ring spinning={true} className={"size-4"} />}
                {children}
            </span>
        </Headless.Button>
    );
}
