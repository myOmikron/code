import React from "react";
import clsx from "clsx";
import * as Headless from "@headlessui/react";
import {
    Badge as CatalystBadge,
    BadgeButton as CatalystBadgeButton,
    type BadgeButtonProps,
    type BadgeProps,
} from "../base/badge.tsx";
import { Link } from "../base/link.tsx";
import { Badge as ConsoleBadge, type BadgeColor } from "../atlantis/badge.tsx";
import { FOCUS } from "../atlantis/shape.ts";
import { themed } from "../../theme/themed.tsx";

export type { BadgeProps, BadgeButtonProps };

/** The properties of a {@link Badge}, the span's ones included */
type BadgeElementProps = BadgeProps & React.ComponentPropsWithoutRef<"span">;

/** Catalyst colours that read as failed, due or offline */
const ALERT_COLORS = new Set(["red", "rose", "orange", "pink"]);

/** Catalyst colours that read as lit or notable */
const WARM_COLORS = new Set(["amber", "yellow"]);

/**
 * The console colour of a Catalyst badge colour: red ones `alert`, yellow ones `warm`, zinc `muted`,
 * every other one teal
 *
 * @param color the Catalyst colour
 * @returns the console colour
 */
function consoleColor(color: BadgeProps["color"]): BadgeColor {
    if (color === undefined || color === "zinc") return "muted";
    if (ALERT_COLORS.has(color)) return "alert";
    if (WARM_COLORS.has(color)) return "warm";
    return "info";
}

/**
 * The Atlantis look of {@link Badge}: an outlined status cell
 *
 * @param props the properties of the badge
 * @returns the badge
 */
function AtlantisBadge(props: BadgeElementProps) {
    const { color, ...other } = props;
    return <ConsoleBadge {...other} color={consoleColor(color)} />;
}

/**
 * A small coloured status label
 *
 * @example
 * ```tsx
 * <Badge color="lime">Active</Badge>
 * <Badge color="red">Overdue</Badge>
 * ```
 */
export const Badge = themed<BadgeElementProps>("Badge", { catalyst: CatalystBadge, atlantis: AtlantisBadge });

/**
 * The Atlantis look of {@link BadgeButton}: the cell lights up while hovered or pressed
 */
const AtlantisBadgeButton = React.forwardRef(function AtlantisBadgeButton(
    props: BadgeButtonProps,
    ref: React.ForwardedRef<HTMLElement>,
) {
    const { color, className, children, ...other } = props;
    const classes = clsx(className, FOCUS, "group relative inline-flex cursor-pointer data-hover:brightness-125");
    const badge = <ConsoleBadge color={consoleColor(color)}>{children}</ConsoleBadge>;

    if ("href" in other) {
        return (
            <Link {...other} className={classes} ref={ref as React.ForwardedRef<HTMLAnchorElement>}>
                {badge}
            </Link>
        );
    }
    return (
        <Headless.Button {...other} className={classes} ref={ref}>
            {badge}
        </Headless.Button>
    );
});

/**
 * A {@link Badge} that acts as a button or a link
 */
export const BadgeButton = themed<React.ComponentProps<typeof CatalystBadgeButton>>("BadgeButton", {
    catalyst: CatalystBadgeButton,
    atlantis: AtlantisBadgeButton,
});
