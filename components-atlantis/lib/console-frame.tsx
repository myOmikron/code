import React from "react";
import clsx from "clsx";
import { FRAME_BAND, FRAME_FILL, LABEL } from "./shape.ts";

/**
 * The properties for {@link ConsoleFrame}
 */
export type ConsoleFrameProps = {
    /** The code line in the middle of the header, `2563_25 // 14:02` */
    title?: React.ReactNode;
    /** The label on the left of the header, `Atlantis // Stadtübersicht` */
    left?: React.ReactNode;
    /** The label on the right of the header */
    right?: React.ReactNode;
    /** The footer line, below the content */
    footer?: React.ReactNode;
    /** Draw the frame only from the `lg` breakpoint on, below it the content stands alone */
    wideOnly?: boolean;
    /** Let the backdrop show through the dark inside of the band */
    translucent?: boolean;
    /** Additional classes for the frame, for its size and placement */
    className?: string;
    /** Additional classes for the content between header and footer */
    bodyClassName?: string;
    /** The content */
    children?: React.ReactNode;
};

/**
 * The frame around a whole console screen: a thick teal band with chamfered corners and notches
 * in its top and bottom edges, a header line of labels inside it and an optional footer line
 */
export function ConsoleFrame(props: ConsoleFrameProps) {
    const wide = props.wideOnly ? "max-lg:hidden" : "";
    const header = props.title || props.left || props.right;

    return (
        <div className={clsx(props.className, props.wideOnly ? "lg:p-4" : "p-4", "relative flex flex-col")}>
            <div
                aria-hidden={"true"}
                className={clsx(
                    wide,
                    FRAME_BAND,
                    "from-atl-frame to-atl-frame-deep pointer-events-none absolute inset-0 bg-linear-to-b",
                )}
            />
            <div
                aria-hidden={"true"}
                className={clsx(
                    wide,
                    FRAME_FILL,
                    props.translucent ? "bg-atl-void/40" : "bg-atl-void",
                    "pointer-events-none absolute inset-1.5",
                )}
            />
            {header && (
                <div
                    className={clsx(
                        wide,
                        LABEL,
                        "relative grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3 px-4 pt-2",
                    )}
                >
                    <span className={"text-atl-mute truncate"}>{props.left}</span>
                    <span className={"font-atl text-atl-ink text-xs tracking-[0.12em] whitespace-nowrap"}>
                        {props.title}
                    </span>
                    <span className={"text-atl-mute truncate text-right"}>{props.right}</span>
                </div>
            )}
            <div className={clsx(props.bodyClassName, "relative flex min-h-0 grow flex-col")}>{props.children}</div>
            {props.footer && (
                <div className={clsx(wide, LABEL, "text-atl-ink relative px-5 pt-1 pb-2")}>{props.footer}</div>
            )}
        </div>
    );
}
