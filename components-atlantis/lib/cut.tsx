import React from "react";
import clsx from "clsx";
import { CUT, CUT_INNER, CUT_RING } from "./shape.ts";

/**
 * The properties for {@link Cut}
 */
export type CutProps = {
    /** The chamfer's size, `md` by default */
    size?: keyof typeof CUT;
    /** The frame's colour as a background class, `bg-atl-edge` */
    line: string;
    /** The fill's colour as a background class, opaque unless `translucent` */
    fill: string;
    /**
     * Draw the frame as a ring of its own, so a translucent fill lets the backdrop through; `line`
     * then cannot react to the content (`has-[…]`)
     */
    translucent?: boolean;
    /** Additional classes for the frame, for size, placement and `drop-shadow` */
    className?: string;
    /** Additional classes for the fill */
    innerClassName?: string;
    /** The content */
    children?: React.ReactNode;
};

/**
 * A surface with a one pixel frame and the chamfered bottom right corner, the frame following the chamfer
 */
export function Cut(props: CutProps) {
    const size = props.size ?? "md";

    if (!props.translucent) {
        return (
            <div className={clsx(props.className, CUT[size], props.line, "flex flex-col p-px")}>
                <div className={clsx(props.innerClassName, CUT_INNER[size], props.fill, "flex grow flex-col")}>
                    {props.children}
                </div>
            </div>
        );
    }

    return (
        <div className={clsx(props.className, CUT[size], "relative flex flex-col p-px")}>
            <div
                aria-hidden={"true"}
                className={clsx(CUT_RING[size], props.line, "pointer-events-none absolute inset-0")}
            />
            <div className={clsx(props.innerClassName, CUT_INNER[size], props.fill, "relative flex grow flex-col")}>
                {props.children}
            </div>
        </div>
    );
}
