import React from "react";
import clsx from "clsx";

/**
 * What a {@link Badge} signals
 *
 * - `info`: on, active, informational
 * - `warm`: lit, notable
 * - `alert`: failed, due or offline
 * - `muted`: off or unknown
 */
export type BadgeColor = "info" | "warm" | "alert" | "muted";

/**
 * The properties for {@link Badge}
 */
export type BadgeProps = {
    /** What the badge signals, `info` by default */
    color?: BadgeColor;
    /** Fill the badge, like a lit cell */
    on?: boolean;
    /** Let it breathe, for something live or in progress */
    pulse?: boolean;
} & React.ComponentPropsWithoutRef<"span">;

/**
 * The classes of one {@link BadgeColor}
 */
type Tone = {
    /** Outlined */
    off: string;
    /** Filled */
    on: string;
};

const COLORS: Record<BadgeColor, Tone> = {
    info: { off: "border-atl-frame bg-atl-frame/12 text-atl-ink", on: "border-atl-frame bg-atl-frame text-atl-on" },
    warm: { off: "border-atl-warm/70 text-atl-warm", on: "border-atl-warm bg-atl-warm text-atl-on" },
    alert: { off: "border-atl-alert/70 text-atl-alert", on: "border-atl-alert bg-atl-alert text-atl-on" },
    muted: { off: "border-atl-edge text-atl-mute", on: "border-atl-mute bg-atl-mute text-atl-on" },
};

/**
 * A small status cell, outlined or filled
 */
export function Badge(props: BadgeProps) {
    const { color = "info", on, pulse, className, children, ...other } = props;

    return (
        <span
            {...other}
            className={clsx(
                className,
                on ? COLORS[color].on : COLORS[color].off,
                pulse && "animate-atl-breathe",
                "inline-flex items-center gap-1.5 border px-1.5 text-xs/5 tracking-wider uppercase",
            )}
        >
            {children}
        </span>
    );
}
