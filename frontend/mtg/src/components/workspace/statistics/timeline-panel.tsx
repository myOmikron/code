import clsx from "clsx";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { seriesColor } from "src/components/charts/colors";
import { StatAxis, StatScale } from "src/components/workspace/statistics/stat-axes";
import { StatPanel } from "src/components/workspace/statistics/stat-panel";
import { useStatPlace } from "src/components/workspace/statistics/stat-sections";
import { usePointedPlace } from "src/components/workspace/statistics/use-pointed-place";
import { ticksUpTo } from "src/utils/chart-ticks";
import { monthlyTimeline } from "src/utils/collection-stats";
import type { TimelinePoint } from "src/utils/collection-stats";
import { formatCount, formatCurrency, formatCurrencyCompact, formatMonth } from "src/utils/format";

/** The properties for {@link TimelinePanel} */
export type TimelinePanelProps = {
    /** The months in which something was added, oldest first, at least one */
    timeline: Array<TimelinePoint>;
};

/**
 * What a collection was worth over time and how many cards it had: two charts on one time axis, as
 * the two measures share no scale. The month that is pointed at is read in both.
 *
 * @returns the panel
 */
export function TimelinePanel({ timeline }: TimelinePanelProps) {
    const [t] = useTranslation("collection");
    const { shape, size } = useStatPlace();
    const flat = shape === "flat";
    const big = shape === "large" && size === "big";
    const months = useMemo(() => monthlyTimeline(timeline), [timeline]);
    const last = months.length - 1;
    const { pointed, chart, area } = usePointedPlace({
        label: t("heading.timeline"),
        count: months.length,
        resting: last,
        describe: (place) => {
            const { month, value, cards } = months[place]!;
            return `${formatMonth(month)}: ${t("label.market-value")} ${formatCurrency(value)}, ${t("label.total-cards")} ${formatCount(cards)}`;
        },
    });
    const plot = {
        months: months.map(({ month }) => month),
        pointed,
        area: area(({ x, width }) => Math.round((x / width) * last)),
        labels: big ? 5 : 3,
    };

    return (
        <StatPanel title={t("heading.timeline")} hint={t("description.timeline")}>
            <div
                {...chart}
                className={clsx(
                    "flex min-h-0 flex-1 rounded-sm focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-(--color-brand-500)",
                    flat ? "gap-6" : "flex-col gap-3",
                )}
            >
                <TimelinePlot
                    {...plot}
                    name={t("label.market-value")}
                    values={months.map(({ value }) => value)}
                    ticks={ticksUpTo(months[last]!.value, big ? 4 : 3)}
                    format={formatCurrency}
                    formatTick={formatCurrencyCompact}
                    dated={true}
                    named={flat}
                    className={flat ? "w-88 shrink-0" : big ? "min-h-64 flex-1" : "h-32"}
                />
                <TimelinePlot
                    {...plot}
                    name={t("label.total-cards")}
                    values={months.map(({ cards }) => cards)}
                    ticks={ticksUpTo(months[last]!.cards, flat ? 3 : 2, true)}
                    format={formatCount}
                    formatTick={formatCount}
                    dated={flat}
                    named={true}
                    className={flat ? "w-72 shrink-0" : big ? "h-36" : "h-24"}
                />
            </div>
        </StatPanel>
    );
}

/** The properties for {@link TimelinePlot} */
type TimelinePlotProps = {
    /** What is drawn */
    name: string;
    /** The months */
    months: Array<string>;
    /** Its value in each month */
    values: Array<number>;
    /** The marks of its scale */
    ticks: Array<number>;
    /** How a value is written */
    format: (value: number) => string;
    /** How a mark of the scale is written */
    formatTick: (value: number) => string;
    /** The month that is pointed at, `null` for none */
    pointed: number | null;
    /** What lets the reader point into the drawing area */
    area: ReturnType<ReturnType<typeof usePointedPlace>["area"]>;
    /** How many months there is room to name */
    labels: number;
    /** Whether it says which month is read, where no plot above does */
    dated: boolean;
    /** Whether the months are named below it, where no plot below does */
    named: boolean;
    /** Its size */
    className: string;
};

/**
 * One measure over time, with its value in the month that is read above it
 *
 * @returns the plot
 */
function TimelinePlot({
    name,
    months,
    values,
    ticks,
    format,
    formatTick,
    pointed,
    area,
    labels,
    dated,
    named,
    className,
}: TimelinePlotProps) {
    const last = months.length - 1;
    const read = pointed ?? last;
    const top = ticks.at(-1) ?? 1;
    const line = values.map((value, index) => `${(index / last) * 100},${100 - (value / top) * 100}`).join(" L ");
    const marks = [...new Set(Array.from({ length: labels }, (_, index) => Math.round((index / (labels - 1)) * last)))];
    const color = seriesColor(0);

    return (
        <div className={clsx("flex flex-col gap-2", className)}>
            <p className={"flex items-baseline gap-2 text-xs text-zinc-500 dark:text-zinc-400"}>
                <span>{name}</span>
                <span className={"font-semibold text-zinc-950 tabular-nums dark:text-white"}>
                    {format(values[read]!)}
                </span>
                {dated && <span className={"ml-auto"}>{formatMonth(months[read]!)}</span>}
            </p>
            <div className={"flex min-h-0 flex-1 flex-col gap-1 pr-1.5 pl-16"}>
                <div {...area} className={"relative min-h-8 flex-1"}>
                    <StatScale ticks={ticks} format={formatTick} />
                    <svg
                        aria-hidden={true}
                        viewBox={"0 0 100 100"}
                        preserveAspectRatio={"none"}
                        className={"absolute inset-0 size-full overflow-visible"}
                    >
                        <path d={`M ${line} L 100,100 L 0,100 Z`} fill={color} fillOpacity={0.12} />
                        <path
                            d={`M ${line}`}
                            fill={"none"}
                            stroke={color}
                            strokeWidth={2}
                            strokeLinejoin={"round"}
                            strokeLinecap={"round"}
                            vectorEffect={"non-scaling-stroke"}
                        />
                    </svg>
                    {pointed !== null && (
                        <span
                            aria-hidden={true}
                            className={"absolute inset-y-0 w-px bg-zinc-950/40 dark:bg-white/40"}
                            style={{ left: `${(read / last) * 100}%` }}
                        />
                    )}
                    <span
                        aria-hidden={true}
                        className={"absolute size-2 -translate-1/2 rounded-full ring-2 ring-white dark:ring-zinc-900"}
                        style={{
                            left: `${(read / last) * 100}%`,
                            top: `${100 - (values[read]! / top) * 100}%`,
                            backgroundColor: color,
                        }}
                    />
                </div>
                {named && (
                    <StatAxis
                        labels={marks.map((month) => ({ at: month / last, text: formatMonth(months[month]!) }))}
                    />
                )}
            </div>
        </div>
    );
}
