import clsx from "clsx";
import type { ReactNode } from "react";
import { StatList } from "src/components/workspace/statistics/stat-list";
import { useStatPlace } from "src/components/workspace/statistics/stat-sections";
import type { StatPlace } from "src/components/workspace/statistics/stat-sections";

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
    /** Its part of the whole as printed behind the value of a bar that lies down */
    share?: string;
    /** Its colour */
    color: string;
};

/** The properties for {@link StatColumns} */
export type StatBarsProps = {
    /** The bars, in the order they are drawn */
    bars: Array<StatBar>;
    /** What the chart shows, for a screen reader */
    label: string;
};

/** The properties for {@link StatRows} */
export type StatRowsProps = StatBarsProps & {
    /** Whether the names need more room than a word or two */
    long?: boolean;
};

/**
 * How long each bar is, against the longest one
 *
 * @param bars the bars
 * @param full the length of the longest one, in CSS
 *
 * @returns gives the length of a bar, at least a sliver for one that holds something
 */
function lengthsOf(bars: Array<StatBar>, full: string): (bar: StatBar) => string {
    const longest = Math.max(...bars.map((bar) => bar.value), 0);
    return ({ value }) => (longest === 0 || value === 0 ? "0" : `max(2px, ${full} * ${value / longest})`);
}

/**
 * How high bars that stand up are drawn
 *
 * @param place where the chart lies
 * @param place.shape the shape of the Tab
 * @param place.size the room it takes in a large Tab
 *
 * @returns the classes
 */
export function columnHeight({ shape, size }: StatPlace): string {
    if (shape === "flat") return "min-h-16 flex-1";
    if (shape === "narrow") return "h-28";
    return size === "big" ? "min-h-64 flex-1" : "min-h-36 flex-1";
}

/**
 * Bars standing up, each with its value on top
 *
 * @returns the chart
 */
export function StatColumns({ bars, label }: StatBarsProps) {
    const place = useStatPlace();
    const big = place.shape === "large" && place.size === "big";
    const height = lengthsOf(bars, big ? "(100% - 1.375rem)" : "(100% - 1.125rem)");
    return (
        <ul aria-label={label} className={clsx("flex items-stretch gap-1", columnHeight(place))}>
            {bars.map((bar) => (
                <li
                    key={bar.key}
                    title={bar.description}
                    aria-label={bar.description}
                    className={clsx(
                        "flex min-w-0 flex-1 flex-col items-center gap-0.5 tabular-nums",
                        place.shape === "flat" && "min-w-9",
                        big ? "text-sm/5" : "text-[11px]/4",
                    )}
                >
                    <span
                        aria-hidden={true}
                        className={"flex min-h-0 w-full flex-1 flex-col items-center justify-end gap-0.5"}
                    >
                        <span className={"shrink-0 tracking-tight whitespace-nowrap text-zinc-600 dark:text-zinc-300"}>
                            {bar.text ?? bar.value}
                        </span>
                        <span
                            className={clsx("w-full shrink-0 rounded-t-sm", big ? "max-w-14" : "max-w-10")}
                            style={{ height: height(bar), backgroundColor: bar.color }}
                        />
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
 * Bars lying down, each with its name in front and its value and share behind
 *
 * @returns the chart
 */
export function StatRows({ bars, label, long = false }: StatRowsProps) {
    const width = lengthsOf(bars, "100%");
    const digits = Math.max(4, ...bars.map((bar) => String(bar.text ?? bar.value).length + 1));
    const shares = bars.some((bar) => bar.share !== undefined);
    return (
        <StatList label={label} rowHeight={16} columnWidth={long ? 352 : shares ? 296 : 256} count={bars.length}>
            {bars.map((bar) => (
                <li
                    key={bar.key}
                    title={bar.description}
                    aria-label={bar.description}
                    className={"flex items-center gap-2 text-xs"}
                >
                    <span
                        aria-hidden={true}
                        className={clsx(
                            "shrink-0 truncate text-zinc-600 dark:text-zinc-300",
                            long ? "w-[48%] max-w-56" : "w-24",
                        )}
                    >
                        {bar.label}
                    </span>
                    <span
                        aria-hidden={true}
                        className={"h-2.5 min-w-0 flex-1 rounded-r-sm bg-zinc-950/3 dark:bg-white/5"}
                    >
                        <span
                            className={"block h-full rounded-r-sm"}
                            style={{ width: width(bar), backgroundColor: bar.color }}
                        />
                    </span>
                    <span
                        aria-hidden={true}
                        className={"shrink-0 text-right font-medium text-zinc-950 tabular-nums dark:text-white"}
                        style={{ width: `${digits}ch` }}
                    >
                        {bar.text ?? bar.value}
                    </span>
                    {shares && (
                        <span
                            aria-hidden={true}
                            className={
                                "w-10 shrink-0 text-right whitespace-nowrap text-zinc-500 tabular-nums dark:text-zinc-400"
                            }
                        >
                            {bar.share}
                        </span>
                    )}
                </li>
            ))}
        </StatList>
    );
}
