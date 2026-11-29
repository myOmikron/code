import React from "react";
import clsx from "clsx";
import { LABEL } from "./shape.ts";

/**
 * Which way a {@link Stat} moved
 */
export type StatTrend = "up" | "down" | "flat";

/**
 * The properties for {@link Stat}
 */
export type StatProps = {
    /** What is measured, `Wohnzimmer // WZ1` */
    label: React.ReactNode;
    /** The current value, large */
    value: React.ReactNode;
    /** The unit after the value, `°C` */
    unit?: React.ReactNode;
    /** The change next to the value with its sign, `+0.4 / 1 h` */
    change?: React.ReactNode;
    /** Which way the value moved, drawn as an arrow in front of the change */
    trend?: StatTrend;
    /** A line below the value */
    detail?: React.ReactNode;
    /** Set the change and the detail in red */
    alert?: boolean;
    /** Additional classes */
    className?: string;
};

const TREND_SHAPES: Record<StatTrend, string> = {
    up: "M0 8L4 1L8 8Z",
    down: "M0 0L8 0L4 7Z",
    flat: "M0 3H8V5H0Z",
};

/**
 * One value without a frame: label, the value large in Michroma with its unit, the change with
 * its trend, a detail line
 *
 * Framed in a small panel it is a {@link Readout}.
 */
export function Stat(props: StatProps) {
    const quiet = props.alert ? "text-atl-alert" : "text-atl-mute";

    return (
        <div className={clsx(props.className, "flex flex-col gap-2")}>
            <span className={clsx(LABEL, "text-atl-mute")}>{props.label}</span>
            <span className={"flex flex-wrap items-baseline gap-x-3 gap-y-1"}>
                <span className={"flex items-baseline gap-1"}>
                    <span className={"font-atl-display text-atl-ink text-2xl tracking-[0.06em] tabular-nums"}>
                        {props.value}
                    </span>
                    {props.unit && <span className={"text-atl-mute text-sm"}>{props.unit}</span>}
                </span>
                {(props.change || props.trend) && (
                    <span
                        className={clsx(
                            "flex items-center gap-1 text-xs tabular-nums",
                            props.alert ? "text-atl-alert" : "text-atl-cyan",
                        )}
                    >
                        {props.trend && (
                            <svg viewBox={"0 0 8 8"} aria-hidden={"true"} className={"size-2 fill-current"}>
                                <path d={TREND_SHAPES[props.trend]} />
                            </svg>
                        )}
                        {props.change}
                    </span>
                )}
            </span>
            {props.detail && <span className={clsx(LABEL, quiet)}>{props.detail}</span>}
        </div>
    );
}
