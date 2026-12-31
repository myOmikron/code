import clsx from "clsx";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { seriesColor } from "src/components/charts/colors";
import { StatAxis } from "src/components/workspace/statistics/stat-axes";
import { columnHeight } from "src/components/workspace/statistics/stat-bars";
import { StatPanel } from "src/components/workspace/statistics/stat-panel";
import { useStatPlace } from "src/components/workspace/statistics/stat-sections";
import { usePointedPlace } from "src/components/workspace/statistics/use-pointed-place";
import { everyYear } from "src/utils/collection-stats";
import type { Bucket } from "src/utils/collection-stats";
import { formatCount } from "src/utils/format";

/** How many years lie between two that are named */
const LABEL_STEPS = [1, 2, 5, 10, 20];

/** How many years there is room to name */
const LABELS = 7;

/** The properties for {@link YearsPanel} */
export type YearsPanelProps = {
    /** The years that hold copies, oldest first, at least one */
    years: Array<Bucket>;
};

/**
 * From which years the printings are. The bars are too many to print every value, so only one is
 * read: the highest, or the one that is pointed at.
 *
 * @returns the panel
 */
export function YearsPanel({ years }: YearsPanelProps) {
    const [t] = useTranslation("collection");
    const [tg] = useTranslation();
    const place = useStatPlace();
    const bars = useMemo(() => everyYear(years), [years]);
    const most = Math.max(...bars.map((bar) => bar.cards));
    const highest = bars.findIndex((bar) => bar.cards === most);
    const middle = (index: number) => (index + 0.5) / bars.length;
    const { pointed, chart, area } = usePointedPlace({
        label: t("heading.years"),
        count: bars.length,
        resting: highest,
        describe: (index) => {
            const { key, cards } = bars[index]!;
            return `${key}: ${tg("label.cards", { count: cards, amount: formatCount(cards) })}`;
        },
    });
    const read = pointed ?? highest;
    const step = LABEL_STEPS.find((years) => bars.length / years <= LABELS) ?? LABEL_STEPS.at(-1)!;

    return (
        <StatPanel title={t("heading.years")} hint={t("description.years")}>
            <div
                {...chart}
                className={clsx(
                    "flex flex-col gap-1 rounded-sm focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-(--color-brand-500)",
                    columnHeight(place),
                )}
                style={place.shape === "flat" ? { width: `max(12rem, ${bars.length * 0.875}rem)` } : undefined}
            >
                <p
                    aria-hidden={true}
                    className={"relative h-4 shrink-0 text-[11px]/4 whitespace-nowrap text-zinc-500 dark:text-zinc-400"}
                >
                    <span
                        className={"absolute top-0 -translate-x-1/2"}
                        style={{ left: `clamp(2.5rem, ${middle(read) * 100}%, 100% - 2.5rem)` }}
                    >
                        {`${bars[read]!.key}: `}
                        <span className={"font-medium text-zinc-950 tabular-nums dark:text-white"}>
                            {formatCount(bars[read]!.cards)}
                        </span>
                    </span>
                </p>
                <div
                    {...area(({ x, width }) => Math.floor((x / width) * bars.length))}
                    className={"flex min-h-0 flex-1 items-end border-b border-zinc-950/10 dark:border-white/10"}
                >
                    {bars.map((bar, index) => (
                        <span key={bar.key} className={"flex h-full min-w-0 flex-1 items-end justify-center px-px"}>
                            <span
                                className={clsx(
                                    "w-full max-w-10 rounded-t-sm",
                                    pointed !== null && pointed !== index && "opacity-40",
                                )}
                                style={{
                                    height: bar.cards === 0 ? 0 : `max(2px, ${(bar.cards / most) * 100}%)`,
                                    backgroundColor: seriesColor(0),
                                }}
                            />
                        </span>
                    ))}
                </div>
                <StatAxis
                    labels={bars.flatMap(({ key }, index) =>
                        Number(key) % step === 0 ? [{ at: middle(index), text: key }] : [],
                    )}
                />
            </div>
        </StatPanel>
    );
}
