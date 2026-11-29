import React from "react";
import clsx from "clsx";
import { CUT, CUT_INNER } from "./shape.ts";

/**
 * The properties for {@link Cut}
 */
export type CutProps = {
    /** The chamfer's size, `md` by default */
    size?: keyof typeof CUT;
    /** The frame's colour as a background class, `bg-atl-edge` */
    line: string;
    /** The fill's colour as a background class, it has to be opaque */
    fill: string;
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

    return (
        <div className={clsx(props.className, CUT[size], props.line, "flex flex-col p-px")}>
            <div className={clsx(props.innerClassName, CUT_INNER[size], props.fill, "flex grow flex-col")}>
                {props.children}
            </div>
        </div>
    );
}
