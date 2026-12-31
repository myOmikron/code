import type { ReactNode } from "react";

/** One bar */
export type StatBar = {
    /** Tells it apart */
    key: string;
    /** What stands under or in front of it */
    label: ReactNode;
    /** What it is called in words, with its value, for the tooltip and a screen reader */
    description: string;
    /** How long it is */
    value: number;
    /** The value as printed, the plain number by default */
    text?: string;
    /** Its colour */
    color: string;
};

/** The properties for {@link StatColumns} and {@link StatRows} */
export type StatBarsProps = {
    /** The bars, in the order they are drawn */
    bars: Array<StatBar>;
    /** What the chart shows, for a screen reader */
    label: string;
};

/**
 * The share of the longest bar each one fills
 *
 * @param bars the bars
 *
 * @returns gives the share of a bar in percent
 */
function sharesOf(bars: Array<StatBar>): (bar: StatBar) => string {
    const longest = Math.max(...bars.map((bar) => bar.value), 0);
    return ({ value }) => (longest === 0 || value === 0 ? "0" : `max(2px, ${(value / longest) * 100}%)`);
}

/**
 * Bars standing up, each with its value on top
 *
 * @returns the chart
 */
export function StatColumns({ bars, label }: StatBarsProps) {
    const share = sharesOf(bars);
    return (
        <ul aria-label={label} className={"flex h-28 items-stretch gap-1"}>
            {bars.map((bar) => (
                <li
                    key={bar.key}
                    title={bar.description}
                    aria-label={bar.description}
                    className={"flex min-w-0 flex-1 flex-col items-center gap-0.5 text-[11px]/4 tabular-nums"}
                >
                    <span aria-hidden={true} className={"flex min-h-0 w-full flex-1 flex-col items-center justify-end"}>
                        <span className={"shrink-0 tracking-tight whitespace-nowrap text-zinc-600 dark:text-zinc-300"}>
                            {bar.text ?? bar.value}
                        </span>
                        <span className={"min-h-0 w-full max-w-10 shrink"} style={{ height: share(bar) }}>
                            <span className={"block h-full rounded-t-sm"} style={{ backgroundColor: bar.color }} />
                        </span>
                    </span>
                    <span
                        aria-hidden={true}
                        className={
                            "flex w-full justify-center border-t border-zinc-950/10 pt-0.5 text-zinc-500 dark:border-white/10 dark:text-zinc-400"
                        }
                    >
                        {bar.label}
                    </span>
                </li>
            ))}
        </ul>
    );
}

/**
 * Bars lying down, each with its name in front and its value behind
 *
 * @returns the chart
 */
export function StatRows({ bars, label }: StatBarsProps) {
    const share = sharesOf(bars);
    return (
        <ul aria-label={label} className={"flex flex-col gap-1.5"}>
            {bars.map((bar) => (
                <li
                    key={bar.key}
                    title={bar.description}
                    aria-label={bar.description}
                    className={"flex items-center gap-2 text-xs"}
                >
                    <span aria-hidden={true} className={"w-24 shrink-0 truncate text-zinc-600 dark:text-zinc-300"}>
                        {bar.label}
                    </span>
                    <span
                        aria-hidden={true}
                        className={"h-2.5 min-w-0 flex-1 rounded-r-sm bg-zinc-950/3 dark:bg-white/5"}
                    >
                        <span
                            className={"block h-full rounded-r-sm"}
                            style={{ width: share(bar), backgroundColor: bar.color }}
                        />
                    </span>
                    <span
                        aria-hidden={true}
                        className={"w-8 shrink-0 text-right font-medium text-zinc-950 tabular-nums dark:text-white"}
                    >
                        {bar.text ?? bar.value}
                    </span>
                </li>
            ))}
        </ul>
    );
}
