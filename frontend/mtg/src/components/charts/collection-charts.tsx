import { useTranslation } from "react-i18next";
import type { CollectionStats } from "src/utils/collection-stats";
import { MANA_CURVE_CAP } from "src/utils/collection-stats";
import { formatCurrencyCompact, formatMonth } from "src/utils/format";
import { ChartCard } from "src/components/charts/chart-card";
import { BarDistribution } from "src/components/charts/bar-distribution";
import { SharePie } from "src/components/charts/share-pie";
import { ProfileRadar } from "src/components/charts/profile-radar";
import { CollectionTimeline } from "src/components/charts/collection-timeline";
import { colorPip } from "src/components/charts/pip-tick";
import { PriceScatter } from "src/components/charts/price-scatter";
import { MAGIC_COLORS, RARITY_COLORS, seriesColor } from "src/components/charts/colors";
import { rarityRank, useCollectionLabels } from "src/components/collection-labels";

/** How tall the format rail is drawn, one readable row per tracked format */
const FORMAT_CHART_HEIGHT = 560;

/**
 * The properties for {@link CollectionCharts}
 */
export type CollectionChartsProps = {
    /** Everything already counted */
    stats: CollectionStats;
    /**
     * Whether the charts drawn in money are among them, `true` unless said
     * otherwise. Off for somebody else's collection.
     */
    prices?: boolean;
};

/**
 * Every chart of the statistics tab, in one module on purpose.
 *
 * This is the only place that pulls in recharts, and recharts is by far the
 * heaviest thing the app ships. Keeping it behind a single import boundary is
 * what lets the statistics page paint its numbers immediately and stream the
 * drawings in afterwards, instead of waiting on a third of a megabyte before
 * showing anything at all.
 *
 * @returns the charts
 */
export function CollectionCharts({ stats, prices = true }: CollectionChartsProps) {
    const [t] = useTranslation("collection");
    const [tg] = useTranslation();
    const labels = useCollectionLabels();

    /**
     * Renders a copy count for a tooltip
     *
     * @param value the count
     *
     * @returns the localised text
     */
    const cards = (value: number) => tg("label.cards", { count: value, amount: value });

    return (
        <>
            <div className={"grid gap-6 lg:not-in-data-tab:grid-cols-2 @4xl:grid-cols-2"}>
                <ChartCard title={t("heading.mana-curve")} hint={t("description.mana-curve")}>
                    <BarDistribution
                        data={stats.manaCurve.map((bucket) => ({
                            label: bucket.key === String(MANA_CURVE_CAP) ? `${MANA_CURVE_CAP}+` : bucket.key,
                            value: bucket.cards,
                        }))}
                        format={cards}
                    />
                </ChartCard>
                <ChartCard title={t("heading.color-identity")} hint={t("description.color-identity")}>
                    <ProfileRadar
                        data={stats.colorIdentity.map((bucket) => ({
                            label: labels.color(bucket.key),
                            value: bucket.cards,
                            // The bucket key already is the pip Scryfall
                            // serves — `W`, `U`, `B`, `R`, `G`.
                            pip: colorPip(bucket.key),
                        }))}
                        format={cards}
                    />
                </ChartCard>
            </div>

            <div className={"grid gap-6 lg:not-in-data-tab:grid-cols-2 @4xl:grid-cols-2"}>
                <ChartCard title={t("heading.pips")} hint={t("description.pips")}>
                    <BarDistribution
                        data={stats.pips.map((bucket) => ({
                            label: labels.color(bucket.key),
                            value: bucket.cards,
                            color: MAGIC_COLORS[bucket.key],
                            pip: colorPip(bucket.key),
                        }))}
                    />
                </ChartCard>
                <ChartCard title={t("heading.color-spread")} hint={t("description.color-spread")}>
                    <BarDistribution
                        data={stats.colorSpread.map((bucket, index) => ({
                            label: labels.spread(bucket.key),
                            value: bucket.cards,
                            color: index === 0 ? MAGIC_COLORS.C : seriesColor(index),
                        }))}
                        format={cards}
                    />
                </ChartCard>
            </div>

            <div className={"grid gap-6 lg:not-in-data-tab:grid-cols-2 @4xl:grid-cols-2"}>
                <ChartCard title={t("heading.types")}>
                    {/* Rows rather than a donut: Magic has a dozen card types,
                        and a ring of a dozen slices is a colour wheel with a
                        legend to look things up in. Bars put the names next to
                        the lengths and stay readable however many there are.
                        Sorted by size, since the question here is what the
                        collection is mostly made of. */}
                    <BarDistribution
                        layout={"rows"}
                        data={stats.types
                            .filter((bucket) => bucket.cards > 0)
                            .sort((left, right) => right.cards - left.cards)
                            .map((bucket, index) => ({
                                label: labels.type(bucket.key),
                                value: bucket.cards,
                                color: seriesColor(index),
                            }))}
                        format={cards}
                        showValues={true}
                    />
                </ChartCard>
                <ChartCard title={t("heading.rarity")}>
                    <SharePie
                        // Ordered by rarity, not by how many there are: the
                        // whole point of the split is the climb from common to
                        // mythic, and sorting it by size would scramble that.
                        data={[...stats.rarities]
                            .sort((left, right) => rarityRank(left.key) - rarityRank(right.key))
                            .map((bucket) => ({
                                label: labels.rarity(bucket.key),
                                value: bucket.cards,
                                color: RARITY_COLORS[bucket.key],
                            }))}
                        format={cards}
                        arc={true}
                    />
                </ChartCard>
            </div>

            <ChartCard title={t("heading.timeline")} hint={t("description.timeline")} height={300}>
                <CollectionTimeline
                    data={stats.timeline}
                    cardsName={t("label.total-cards")}
                    valueName={t("label.market-value")}
                    value={prices}
                    formatMonth={formatMonth}
                    formatValue={formatCurrencyCompact}
                />
            </ChartCard>

            {prices && (
                <div className={"grid gap-6 lg:not-in-data-tab:grid-cols-2 @4xl:grid-cols-2"}>
                    <ChartCard title={t("heading.value-distribution")} hint={t("description.value-distribution")}>
                        <BarDistribution
                            data={stats.valueBuckets.map((bucket, index) => ({
                                label: labels.value(bucket.key),
                                value: bucket.cards,
                                color: seriesColor(index + 2),
                            }))}
                            format={cards}
                        />
                    </ChartCard>
                    {stats.pricePoints.length > 0 && (
                        <ChartCard title={t("heading.purchase-vs-market")} hint={t("description.purchase-vs-market")}>
                            <PriceScatter
                                data={stats.pricePoints}
                                purchaseName={t("label.purchase-price")}
                                marketName={t("label.market-value")}
                                formatValue={formatCurrencyCompact}
                            />
                        </ChartCard>
                    )}
                </div>
            )}

            <div className={"grid gap-6 lg:not-in-data-tab:grid-cols-2 @4xl:grid-cols-2"}>
                <ChartCard title={t("heading.years")} hint={t("description.years")}>
                    <BarDistribution
                        data={stats.years.map((bucket) => ({ label: bucket.key, value: bucket.cards }))}
                        color={"#818cf8"}
                        format={cards}
                    />
                </ChartCard>
                <ChartCard title={t("heading.sets")}>
                    <BarDistribution
                        data={stats.sets.map((bucket) => ({ label: bucket.key, value: bucket.cards }))}
                        layout={"rows"}
                        labelWidth={56}
                        showValues={true}
                        color={"#8b5cf6"}
                        format={cards}
                    />
                </ChartCard>
            </div>

            <div className={"grid gap-6 lg:not-in-data-tab:grid-cols-2 @4xl:grid-cols-2"}>
                {/* Taller than the cards beside it, and only the formats the
                    collection actually holds something for: the catalog tracks
                    every format Scryfall reports, and a rail of two dozen rows
                    squeezed into one card height reads as a barcode. */}
                <ChartCard title={t("heading.formats")} hint={t("description.formats")} height={FORMAT_CHART_HEIGHT}>
                    <BarDistribution
                        data={stats.formats
                            .filter((bucket) => bucket.cards > 0)
                            .map((bucket) => ({
                                label: labels.format(bucket.key),
                                value: bucket.cards,
                            }))}
                        layout={"rows"}
                        labelWidth={128}
                        showValues={true}
                        color={"#a855f7"}
                        format={cards}
                    />
                </ChartCard>
                <ChartCard title={t("heading.artists")} hint={t("description.artists")}>
                    <BarDistribution
                        data={stats.artists.map((bucket) => ({ label: bucket.key, value: bucket.cards }))}
                        layout={"rows"}
                        labelWidth={130}
                        color={"#c026d3"}
                        format={cards}
                    />
                </ChartCard>
            </div>

            {stats.keywords.length > 0 && (
                <ChartCard title={t("heading.keywords")} hint={t("description.keywords")}>
                    <BarDistribution
                        data={stats.keywords.map((bucket) => ({ label: bucket.key, value: bucket.cards }))}
                        layout={"rows"}
                        labelWidth={140}
                        color={"#d946ef"}
                        format={cards}
                    />
                </ChartCard>
            )}
        </>
    );
}
