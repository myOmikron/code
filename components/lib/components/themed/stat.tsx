import React from "react";
import clsx from "clsx";
import {
    Stat as CatalystStat,
    StatList,
    StatListContext,
    StatTile as CatalystStatTile,
    type StatProps,
    type StatTileProps,
    type StatTrend,
} from "../base/stat.tsx";
import { Cut } from "../atlantis/cut.tsx";
import { Stat as ConsoleStat } from "../atlantis/stat.tsx";
import { LABEL } from "../atlantis/shape.ts";
import { themed } from "../../theme/themed.tsx";

export type { StatProps, StatTileProps, StatTrend };
export { StatList };

/**
 * The Atlantis look of {@link Stat}: the console's value without a frame, in a small chamfered
 * panel as a card; `sub` is the detail line in the label lettering
 *
 * @param props the Catalyst properties
 * @returns the stat
 */
function AtlantisStat(props: StatProps) {
    const { card, icon, sub, className, ...stat } = props;
    const inList = React.useContext(StatListContext);
    const isCard = card ?? !inList;

    const value = (
        <div className={clsx(!isCard && className, "flex items-start gap-3")}>
            {icon && (
                <span
                    aria-hidden={"true"}
                    className={
                        "border-atl-line bg-atl-void text-atl-frame flex size-9 shrink-0 items-center justify-center border *:data-[slot=icon]:size-5"
                    }
                >
                    {icon}
                </span>
            )}
            <ConsoleStat {...stat} detail={sub} />
        </div>
    );

    if (!isCard) return value;

    return (
        <Cut size={"sm"} line={"bg-atl-edge"} fill={"bg-atl-panel"} className={className} innerClassName={"p-4"}>
            {value}
        </Cut>
    );
}

/**
 * A single statistic: label, value with unit, change and trend, sub-text and an optional icon
 *
 * Renders as a card by default and inline inside a {@link StatList}.
 *
 * @example
 * ```tsx
 * <Stat label="Total users" value={1_234} sub="+12 this week" icon={<UsersIcon />} />
 * <Stat label="Living room" value={21.5} unit="°C" change="+0.4 / 1 h" trend="up" card={false} />
 * ```
 */
export const Stat = themed<StatProps>("Stat", { catalyst: CatalystStat, atlantis: AtlantisStat });

/**
 * The Atlantis look of {@link StatTile}: icon cell, label and value in a small chamfered panel
 *
 * @param props the Catalyst properties
 * @returns the tile
 */
function AtlantisStatTile(props: StatTileProps) {
    const { icon, label, value, sub, className } = props;

    return (
        <Cut
            size={"sm"}
            line={"bg-atl-edge"}
            fill={"bg-atl-panel"}
            className={className}
            innerClassName={"flex-row items-center gap-3 p-3"}
        >
            <span
                aria-hidden={"true"}
                className={
                    "border-atl-line bg-atl-void text-atl-frame flex size-9 shrink-0 items-center justify-center border *:size-5"
                }
            >
                {icon}
            </span>
            <span className={"flex min-w-0 flex-1 flex-col"}>
                <span className={clsx(LABEL, "text-atl-mute truncate")}>{label}</span>
                <span className={"flex items-baseline gap-1.5"}>
                    <span className={"font-atl-display text-atl-ink text-lg tabular-nums"}>{value}</span>
                    {sub && <span className={"text-atl-mute text-xs"}>{sub}</span>}
                </span>
            </span>
        </Cut>
    );
}

/**
 * A compact stat for dense layouts like header strips: icon, label and value side by side
 *
 * @example
 * ```tsx
 * <StatTile icon={<UsersIcon />} label="Total users" value={1_234} />
 * ```
 */
export const StatTile = themed<StatTileProps>("StatTile", { catalyst: CatalystStatTile, atlantis: AtlantisStatTile });
