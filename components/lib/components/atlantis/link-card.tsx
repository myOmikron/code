import React from "react";
import clsx from "clsx";
import * as Headless from "@headlessui/react";
import { ChevronRightIcon } from "@heroicons/react/16/solid";
import { CUT, CUT_INNER, LABEL, MARK } from "./shape.ts";
import { Link } from "../base/link.tsx";
import type { LinkCardColor, LinkCardProps as CatalystLinkCardProps } from "../base/link-card.tsx";

/** Catalyst colours that read as something due or broken, drawn as `alert` */
const ALERT_COLORS = new Set<LinkCardColor>(["red", "rose", "orange"]);

/**
 * The properties for {@link LinkCard}: the Catalyst ones; `color` is drawn teal, red ones as `alert`
 */
export type LinkCardProps = CatalystLinkCardProps & {
    /** Set the icon and the frame in red, for a card leading to something due or broken */
    alert?: boolean;
};

/**
 * A chamfered card that leads to another page: an icon cell, a title with an arrow, a short line below
 *
 * Meant for shortcuts and secondary navigation, slimmer than a {@link Panel}. Hover lights the frame
 * teal and moves the arrow along, pressing it washes the card; focus lights the frame cyan, an outline
 * would be cut off by the chamfer. It preloads on intent; with `external` it is a plain anchor.
 *
 * @example
 * ```tsx
 * <LinkCard href={"/settings"} icon={<Cog8ToothIcon />} header={"Settings"} description={"Notifications and tokens"} />
 * ```
 */
export function LinkCard(props: LinkCardProps) {
    const { icon, header, description, action, nowrap, compact, color, className, ...other } = props;
    const { alert: alertProp, ...link } = other;
    const alert = alertProp || (color !== undefined && ALERT_COLORS.has(color));
    const arrow = clsx(
        "size-4 shrink-0 transition-transform duration-150 group-data-hover:translate-x-0.5 group-data-active:translate-x-1",
        alert ? "text-atl-alert" : "text-atl-frame group-data-hover:text-atl-cyan",
    );

    const frame = clsx(
        className,
        CUT.md,
        "group flex p-px outline-none",
        alert ? "bg-atl-alert" : "bg-atl-edge data-hover:bg-atl-frame",
        "data-focus:bg-atl-cyan focus-visible:bg-atl-cyan",
    );
    const content = (
        <span
            className={clsx(
                CUT_INNER.md,
                "bg-atl-tile flex min-h-11 min-w-0 grow items-center gap-3 transition-colors duration-150",
                "group-data-active:bg-atl-wash-high",
                compact ? "px-3 py-2.5" : "px-4 py-3.5",
            )}
        >
            {icon !== undefined && (
                <span
                    aria-hidden={"true"}
                    className={clsx(
                        "bg-atl-void flex shrink-0 items-center justify-center border",
                        alert ? "border-atl-alert text-atl-alert" : "border-atl-line text-atl-frame",
                        !alert && "group-data-hover:text-atl-cyan",
                        compact ? "size-8 *:size-4" : description ? "size-11 *:size-6" : "size-9 *:size-5",
                    )}
                >
                    {icon}
                </span>
            )}
            <span className={clsx("flex min-w-0 flex-1 flex-col gap-1", !description && "self-center")}>
                <span className={"flex min-w-0 items-center gap-2"}>
                    <span aria-hidden={"true"} className={MARK} />
                    <span className={clsx(LABEL, "text-atl-ink", nowrap ? "truncate" : "text-balance")}>{header}</span>
                    {!action && <ChevronRightIcon aria-hidden={"true"} className={arrow} />}
                </span>
                {description && (
                    <span className={clsx("text-atl-mute text-sm/5", nowrap && "truncate")}>{description}</span>
                )}
            </span>
            {action && (
                <span
                    className={clsx(
                        "text-atl-ink flex shrink-0 items-center gap-1.5 self-center tracking-wider uppercase",
                        compact ? "text-xs" : "text-sm",
                    )}
                >
                    {action}
                    <ChevronRightIcon aria-hidden={"true"} className={arrow} />
                </span>
            )}
        </span>
    );

    if ("external" in link) {
        const { external: _external, ...anchor } = link;
        return (
            <Headless.DataInteractive>
                <a {...anchor} className={frame}>
                    {content}
                </a>
            </Headless.DataInteractive>
        );
    }

    return (
        <Link {...link} className={frame}>
            {content}
        </Link>
    );
}
