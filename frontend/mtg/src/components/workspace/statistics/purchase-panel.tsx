import clsx from "clsx";
import { useTranslation } from "react-i18next";
import { StatAxis, StatScale } from "src/components/workspace/statistics/stat-axes";
import { StatPanel } from "src/components/workspace/statistics/stat-panel";
import { useStatPlace } from "src/components/workspace/statistics/stat-sections";
import { usePointedPlace } from "src/components/workspace/statistics/use-pointed-place";
import type { PointerSpot } from "src/components/workspace/statistics/use-pointed-place";
import { ticksUpTo } from "src/utils/chart-ticks";
import type { PricePoint } from "src/utils/collection-stats";
import { formatCount, formatCurrency, formatCurrencyCompact } from "src/utils/format";

/** The colour of a stack that is worth at least what was paid, as in the Classic layout */
const GAINED = "#10b981";

/** The colour of a stack that is worth less than was paid, as in the Classic layout */
const LOST = "#ef4444";

/** The width of the dot of a single copy, in pixels */
const DOT = 8;

/** The width of the largest dot, in pixels */
const LARGEST_DOT = 20;

/** The properties for {@link PurchasePanel} */
export type PurchasePanelProps = {
    /** The stacks with a purchase price, at least one */
    points: Array<PricePoint>;
};

/**
 * What was paid for a copy against what it is worth, one dot for each stack and larger for more
 * copies. On the diagonal both are the same.
 *
 * @returns the panel
 */
export function PurchasePanel({ points }: PurchasePanelProps) {
    const [t] = useTranslation("collection");
    const [tg] = useTranslation();
    const { shape } = useStatPlace();
    const ticks = ticksUpTo(Math.max(...points.map(({ purchase, market }) => Math.max(purchase, market))), 4);
    const top = ticks.at(-1)!;
    const pricesOf = ({ purchase, market, copies }: PricePoint) =>
        [
            `${t("label.purchase-price")} ${formatCurrency(purchase)}`,
            `${t("label.market-value")} ${formatCurrency(market)}`,
            tg("label.cards", { count: copies, amount: formatCount(copies) }),
        ].join(" · ");
    const { pointed, chart, area } = usePointedPlace({
        label: t("heading.purchase-vs-market"),
        count: points.length,
        resting: 0,
        describe: (place) => `${points[place]!.name}: ${pricesOf(points[place]!)}`,
    });
    const nearest = ({ x, y, width, height }: PointerSpot) => {
        const distances = points.map(({ purchase, market }) =>
            Math.hypot((purchase / top) * width - x, (1 - market / top) * height - y),
        );
        return distances.indexOf(Math.min(...distances));
    };
    const read = pointed === null ? undefined : points[pointed];

    return (
        <StatPanel title={t("heading.purchase-vs-market")} hint={t("description.purchase-vs-market")}>
            <div
                {...chart}
                className={clsx(
                    "flex flex-col gap-2 rounded-sm focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-(--color-brand-500)",
                    shape === "flat" ? "min-h-0 w-96 flex-1" : shape === "narrow" ? "h-72" : "min-h-72 flex-1",
                )}
            >
                <div className={"h-8 shrink-0 text-[11px]/4 text-zinc-500 dark:text-zinc-400"}>
                    {read === undefined ? (
                        <PurchaseLegend />
                    ) : (
                        <>
                            <p className={"truncate font-medium text-zinc-950 dark:text-white"}>{read.name}</p>
                            <p className={"truncate tabular-nums"}>{pricesOf(read)}</p>
                        </>
                    )}
                </div>
                <div className={"flex min-h-0 flex-1 flex-col gap-1 pr-2 pl-16"}>
                    <div {...area(nearest)} className={"relative min-h-16 flex-1"}>
                        <StatScale ticks={ticks} format={formatCurrencyCompact} />
                        <svg
                            aria-hidden={true}
                            viewBox={"0 0 100 100"}
                            preserveAspectRatio={"none"}
                            className={"absolute inset-0 size-full text-zinc-500 dark:text-zinc-400"}
                        >
                            <line
                                x1={0}
                                y1={100}
                                x2={100}
                                y2={0}
                                stroke={"currentColor"}
                                strokeWidth={1.5}
                                strokeDasharray={"6 4"}
                                vectorEffect={"non-scaling-stroke"}
                            />
                        </svg>
                        {points.map((point, index) => (
                            <span
                                key={index}
                                aria-hidden={true}
                                className={clsx(
                                    "absolute -translate-1/2 rounded-full ring-2",
                                    index === pointed
                                        ? "z-10 ring-zinc-950 dark:ring-white"
                                        : "opacity-75 ring-white dark:ring-zinc-900",
                                )}
                                style={{
                                    left: `${(point.purchase / top) * 100}%`,
                                    top: `${(1 - point.market / top) * 100}%`,
                                    width: dotSize(point.copies),
                                    height: dotSize(point.copies),
                                    backgroundColor: point.market >= point.purchase ? GAINED : LOST,
                                }}
                            />
                        ))}
                    </div>
                    <StatAxis labels={ticks.map((tick) => ({ at: tick / top, text: formatCurrencyCompact(tick) }))} />
                </div>
            </div>
        </StatPanel>
    );
}

/**
 * How large a dot is, its area growing with the copies
 *
 * @param copies how many copies the stack holds
 *
 * @returns the width, in pixels
 */
function dotSize(copies: number): number {
    return Math.min(LARGEST_DOT, DOT * Math.sqrt(copies));
}

/**
 * What the two axes and the two colours stand for
 *
 * @returns the legend
 */
function PurchaseLegend() {
    const [t] = useTranslation("collection");
    return (
        <>
            <p className={"truncate"}>{`↑ ${t("label.market-value")} · → ${t("label.purchase-price")}`}</p>
            <ul className={"flex gap-3"}>
                <li className={"flex items-center gap-1.5"}>
                    <span className={"size-2 shrink-0 rounded-full"} style={{ backgroundColor: GAINED }} />
                    {t("label.above-purchase")}
                </li>
                <li className={"flex items-center gap-1.5"}>
                    <span className={"size-2 shrink-0 rounded-full"} style={{ backgroundColor: LOST }} />
                    {t("label.below-purchase")}
                </li>
            </ul>
        </>
    );
}
