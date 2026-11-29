import React from "react";
import clsx from "clsx";
import { Cut } from "./cut.tsx";
import { LABEL } from "./shape.ts";

/**
 * The properties for {@link Readout}
 */
export type ReadoutProps = {
    /** What is measured, `Ortszeit // Lantea` */
    label: React.ReactNode;
    /** The current value, large */
    value: React.ReactNode;
    /** A line below the value */
    detail?: React.ReactNode;
    /** Set the detail in red */
    alert?: boolean;
    /** Additional classes */
    className?: string;
};

/**
 * One value in a small panel: label, the value large in Michroma, a detail line
 */
export function Readout(props: ReadoutProps) {
    return (
        <Cut
            size={"sm"}
            line={"bg-atl-edge"}
            fill={"bg-atl-panel"}
            className={props.className}
            innerClassName={"gap-2 p-2.5"}
        >
            <span className={clsx(LABEL, "text-atl-mute")}>{props.label}</span>
            <span className={"font-atl-display text-atl-ink text-2xl tracking-[0.06em] tabular-nums"}>
                {props.value}
            </span>
            {props.detail && (
                <span className={clsx(LABEL, props.alert ? "text-atl-alert" : "text-atl-mute")}>{props.detail}</span>
            )}
        </Cut>
    );
}
