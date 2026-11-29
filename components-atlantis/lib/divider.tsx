import React from "react";
import clsx from "clsx";
import { LABEL } from "./shape.ts";

/**
 * The properties for {@link Divider}
 */
export type DividerProps = {
    /** A caption in the middle of the line, `Sensor-Scan //3-09` */
    label?: React.ReactNode;
    /** Additional classes */
    className?: string;
};

/**
 * Teal bars between sections, optionally captioned in the middle
 *
 * @param props {@link DividerProps}
 *
 * @returns the divider
 */
export function Divider(props: DividerProps) {
    return (
        <div role={"separator"} className={clsx(props.className, LABEL, "text-atl-ink flex items-center gap-2.5")}>
            <span aria-hidden={"true"} className={"bg-atl-frame-deep h-[3px] flex-1"} />
            {props.label && (
                <>
                    {props.label}
                    <span aria-hidden={"true"} className={"bg-atl-frame-deep h-[3px] flex-1"} />
                </>
            )}
        </div>
    );
}
