import React from "react";
import clsx from "clsx";
import { Cut } from "./cut.tsx";
import { LABEL } from "./shape.ts";

/**
 * What an {@link Alert} tells
 *
 * - `info`: a hint or a state worth knowing
 * - `warm`: notable, needs attention soon
 * - `alert`: failed, broken or due
 */
export type AlertVariant = "info" | "warm" | "alert";

/**
 * The properties for {@link Alert}
 */
export type AlertProps = {
    /** What the alert tells, `info` by default */
    variant?: AlertVariant;
    /** A short title in the label lettering, behind the coloured square */
    title?: React.ReactNode;
    /** Buttons below the text */
    actions?: React.ReactNode;
    /** Additional classes for the alert, for its size and placement */
    className?: string;
    /** The message */
    children?: React.ReactNode;
};

/**
 * The classes of one {@link AlertVariant}
 */
type Look = {
    /** The frame */
    line: string;
    /** The opaque fill */
    fill: string;
    /** The square in front of the title */
    mark: string;
    /** The title's text */
    title: string;
};

const VARIANTS: Record<AlertVariant, Look> = {
    info: { line: "bg-atl-frame", fill: "bg-atl-wash", mark: "bg-atl-frame", title: "text-atl-ink" },
    warm: {
        line: "bg-atl-warm/70",
        fill: "bg-[color-mix(in_srgb,var(--color-atl-warm)_10%,var(--color-atl-void))]",
        mark: "bg-atl-warm",
        title: "text-atl-warm",
    },
    alert: { line: "bg-atl-alert", fill: "bg-atl-alert-wash", mark: "bg-atl-alert", title: "text-atl-alert" },
};

/**
 * A message inside a page: a tinted pane in a frame of its colour
 *
 * `alert` is announced right away, the others politely.
 */
export function Alert(props: AlertProps) {
    const look = VARIANTS[props.variant ?? "info"];

    return (
        <div role={props.variant === "alert" ? "alert" : "status"} className={props.className}>
            <Cut line={look.line} fill={look.fill} innerClassName={"gap-1.5 px-4 py-3"}>
                {props.title && (
                    <p className={clsx(LABEL, look.title, "flex items-center gap-2")}>
                        <span aria-hidden={"true"} className={clsx(look.mark, "size-2 shrink-0")} />
                        {props.title}
                    </p>
                )}
                {props.children && <div className={"text-atl-ink text-sm/6"}>{props.children}</div>}
                {props.actions && <div className={"mt-2 flex flex-wrap gap-2"}>{props.actions}</div>}
            </Cut>
        </div>
    );
}
