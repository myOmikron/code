import { useTranslation } from "react-i18next";
import { MAGIC_COLORS, RARITY_COLORS, seriesColor } from "src/components/charts/colors";
import { CONDITION_ORDER, FINISH_ORDER, conditionLabel, finishLabel } from "src/components/card-attribute-badge";
import { rarityRank, useCollectionLabels } from "src/components/collection-labels";
import { ColorPip } from "src/components/color-pip";
import { StatColumns, StatRows } from "src/components/workspace/statistics/stat-bars";
import type { StatBar } from "src/components/workspace/statistics/stat-bars";
import { StatFigures } from "src/components/workspace/statistics/stat-figures";
import type { StatFigure } from "src/components/workspace/statistics/stat-figures";
import { StatPanel } from "src/components/workspace/statistics/stat-panel";
import { ValuableCards } from "src/components/workspace/statistics/valuable-cards";
import { MANA_CURVE_CAP } from "src/utils/collection-stats";
import type { Bucket, CollectionStats } from "src/utils/collection-stats";
import { formatChance, formatChange, formatCount, formatCurrency } from "src/utils/format";
import { useAppLanguage } from "src/utils/use-app-language";

/** The properties for the panels about what a collection is made of */
export type CollectionPanelProps = {
    /** Everything already counted */
    stats: CollectionStats;
};

/**
 * The headline numbers
 *
 * @returns the panel
 */
export function CollectionFigures({ stats }: CollectionPanelProps) {
    const [t] = useTranslation("collection");
    const language = useAppLanguage();
    const purchases = stats.purchasedCards > 0;
    const change = stats.marketOfPurchased - stats.purchaseTotal;
    const bought: Array<StatFigure> = [
        {
            label: t("label.against-purchase"),
            value: `${change > 0 ? "+" : ""}${formatCurrency(change)}`,
            aside: stats.purchaseTotal > 0 ? formatChange(change / stats.purchaseTotal, language) : undefined,
            trend: change >= 0 ? "up" : "down",
        },
        { label: t("label.purchase-value"), value: formatCurrency(stats.purchaseTotal) },
        { label: t("label.cards-recorded"), value: formatCount(stats.purchasedCards) },
    ];
    const notes = [
        stats.pricedCards < stats.totalCards && t("label.priced-cards", { amount: formatCount(stats.pricedCards) }),
        !purchases && t("label.no-purchase-prices"),
    ].filter((note) => note !== false);

    return (
        <StatFigures
            figures={[
                { label: t("label.market-value"), value: formatCurrency(stats.marketValue) },
                ...(purchases ? bought : []),
                { label: t("label.total-cards"), value: formatCount(stats.totalCards) },
                { label: t("label.sets"), value: formatCount(stats.distinctSets) },
                { label: t("label.average-value"), value: formatCurrency(stats.averageValue) },
                {
                    label: t("label.reserved-list"),
                    value: formatCount(stats.reservedCards),
                    aside: stats.reservedCards > 0 ? formatCurrency(stats.reservedValue) : undefined,
                },
            ]}
            note={notes.length > 0 ? notes.join(" · ") : undefined}
        />
    );
}

/**
 * The most valuable stacks, and the oldest printing
 *
 * @returns the panel
 */
export function CollectionValuablePanel({ stats }: CollectionPanelProps) {
    const [t] = useTranslation("collection");
    return (
        <StatPanel title={t("heading.most-valuable")}>
            <ValuableCards cards={stats.topCards} />
            {stats.oldest !== null && (
                <p className={"w-0 min-w-full text-xs text-zinc-500 dark:text-zinc-400"}>
                    {t("label.oldest-printing", {
                        name: stats.oldest.name,
                        set: stats.oldest.setName,
                        year: stats.oldest.releasedAt.slice(0, 4),
                    })}
                </p>
            )}
        </StatPanel>
    );
}

/** The properties for {@link BucketPanel} */
type BucketPanelProps = {
    /** The heading */
    title: string;
    /** What is being counted */
    hint?: string;
    /** The buckets, in the order they are drawn */
    buckets: Array<Bucket>;
    /** What a bucket is called */
    nameOf: (key: string) => string;
    /** What stands at a bar in place of the name */
    markOf?: (key: string) => StatBar["label"];
    /** How a count is said, as cards by default */
    countLabel?: (count: number) => string;
    /** The colour of a bar where the bucket has one of its own */
    colorOf?: (key: string) => string | undefined;
    /** Whether the bars stand up, for names that fit under one */
    columns?: boolean;
    /** Whether the names need more room than a word or two */
    long?: boolean;
    /** Whether the buckets are the parts of a whole, so that each has a share */
    parts?: boolean;
};

/**
 * How many copies each bucket holds
 *
 * @returns the panel
 */
function BucketPanel({
    title,
    hint,
    buckets,
    nameOf,
    markOf = nameOf,
    countLabel,
    colorOf,
    columns = false,
    long = false,
    parts = false,
}: BucketPanelProps) {
    const [tg] = useTranslation();
    const language = useAppLanguage();
    const total = buckets.reduce((sum, bucket) => sum + bucket.cards, 0);
    const bars = buckets.map(({ key, cards }) => {
        const share = parts && total > 0 ? formatChance(cards / total, language) : undefined;
        const count = countLabel?.(cards) ?? tg("label.cards", { count: cards, amount: formatCount(cards) });
        return {
            key,
            label: markOf(key),
            description: `${nameOf(key)}: ${count}${share === undefined ? "" : ` (${share})`}`,
            value: cards,
            text: formatCount(cards),
            share,
            color: colorOf?.(key) ?? seriesColor(0),
        };
    });
    return (
        <StatPanel title={title} hint={hint}>
            {columns ? <StatColumns bars={bars} label={title} /> : <StatRows bars={bars} label={title} long={long} />}
        </StatPanel>
    );
}

/**
 * The buckets that hold something, the largest first
 *
 * @param buckets the buckets
 *
 * @returns those to draw
 */
function largestFirst(buckets: Array<Bucket>): Array<Bucket> {
    return buckets.filter((bucket) => bucket.cards > 0).sort((left, right) => right.cards - left.cards);
}

/**
 * The buckets that hold something, in an order of their own
 *
 * @param buckets the buckets
 * @param order the keys in order
 *
 * @returns those to draw
 */
function inOrder(buckets: Array<Bucket>, order: Array<string>): Array<Bucket> {
    return order.flatMap((key) => buckets.filter((bucket) => bucket.key === key && bucket.cards > 0));
}

/**
 * The colours of the colour identities
 *
 * @returns the panel
 */
export function CollectionColorsPanel({ stats }: CollectionPanelProps) {
    const [t] = useTranslation("collection");
    const labels = useCollectionLabels();
    return (
        <BucketPanel
            title={t("heading.color-identity")}
            hint={t("description.color-identity")}
            buckets={stats.colorIdentity}
            nameOf={labels.color}
            markOf={(key) => <ColorPip bucket={key} label={labels.color(key)} />}
            colorOf={(key) => MAGIC_COLORS[key]}
            columns={true}
        />
    );
}

/**
 * The card types
 *
 * @returns the panel
 */
export function CollectionTypesPanel({ stats }: CollectionPanelProps) {
    const [t] = useTranslation("collection");
    const labels = useCollectionLabels();
    return <BucketPanel title={t("heading.types")} buckets={largestFirst(stats.types)} nameOf={labels.type} />;
}

/**
 * The rarities, from common upwards
 *
 * @returns the panel
 */
export function CollectionRarityPanel({ stats }: CollectionPanelProps) {
    const [t] = useTranslation("collection");
    const labels = useCollectionLabels();
    return (
        <BucketPanel
            title={t("heading.rarity")}
            buckets={stats.rarities
                .filter((bucket) => bucket.cards > 0)
                .sort((left, right) => rarityRank(left.key) - rarityRank(right.key))}
            nameOf={labels.rarity}
            colorOf={(key) => RARITY_COLORS[key]}
            parts={true}
        />
    );
}

/**
 * The sets with the most copies, by code and name
 *
 * @returns the panel
 */
export function CollectionSetsPanel({ stats }: CollectionPanelProps) {
    const [t] = useTranslation("collection");
    const nameOf = (key: string) => stats.sets.find((set) => set.key === key)?.setName ?? "";
    return (
        <BucketPanel
            title={t("heading.sets")}
            buckets={stats.sets}
            nameOf={(key) => `${nameOf(key)} (${key})`}
            markOf={(key) => (
                <>
                    <span className={"mr-1.5 inline-block w-8 text-zinc-500 dark:text-zinc-400"}>{key}</span>
                    {nameOf(key)}
                </>
            )}
            long={true}
        />
    );
}

/**
 * The conditions, the best one first
 *
 * @returns the panel
 */
export function CollectionConditionPanel({ stats }: CollectionPanelProps) {
    const [t] = useTranslation("collection");
    const [tg] = useTranslation();
    return (
        <BucketPanel
            title={t("heading.condition")}
            buckets={inOrder(stats.conditions, CONDITION_ORDER)}
            nameOf={(key) =>
                conditionLabel(
                    tg,
                    CONDITION_ORDER.find((condition) => condition === key)!,
                )
            }
            parts={true}
        />
    );
}

/**
 * The finishes
 *
 * @returns the panel
 */
export function CollectionFinishPanel({ stats }: CollectionPanelProps) {
    const [t] = useTranslation("collection");
    const [tg] = useTranslation();
    return (
        <BucketPanel
            title={t("heading.finish")}
            buckets={inOrder(stats.finishes, FINISH_ORDER)}
            nameOf={(key) =>
                finishLabel(
                    tg,
                    FINISH_ORDER.find((finish) => finish === key)!,
                )
            }
            parts={true}
        />
    );
}

/**
 * How many copies are in each price class
 *
 * @returns the panel
 */
export function CollectionValuesPanel({ stats }: CollectionPanelProps) {
    const [t] = useTranslation("collection");
    const labels = useCollectionLabels();
    return (
        <BucketPanel
            title={t("heading.value-distribution")}
            hint={t("description.value-distribution")}
            buckets={stats.valueBuckets}
            nameOf={labels.value}
        />
    );
}

/**
 * The mana curve
 *
 * @returns the panel
 */
export function CollectionCurvePanel({ stats }: CollectionPanelProps) {
    const [t] = useTranslation("collection");
    return (
        <BucketPanel
            title={t("heading.mana-curve")}
            hint={t("description.mana-curve")}
            buckets={stats.manaCurve}
            nameOf={(key) => (key === String(MANA_CURVE_CAP) ? `${key}+` : key)}
            columns={true}
        />
    );
}

/**
 * How many colours the cards have
 *
 * @returns the panel
 */
export function CollectionSpreadPanel({ stats }: CollectionPanelProps) {
    const [t] = useTranslation("collection");
    const labels = useCollectionLabels();
    return (
        <BucketPanel
            title={t("heading.color-spread")}
            hint={t("description.color-spread")}
            buckets={stats.colorSpread}
            nameOf={labels.spread}
        />
    );
}

/**
 * The coloured mana symbols in the costs
 *
 * @returns the panel
 */
export function CollectionPipsPanel({ stats }: CollectionPanelProps) {
    const [t] = useTranslation("collection");
    const labels = useCollectionLabels();
    return (
        <BucketPanel
            title={t("heading.pips")}
            hint={t("description.pips")}
            buckets={stats.pips}
            nameOf={labels.color}
            markOf={(key) => <ColorPip bucket={key} label={labels.color(key)} />}
            countLabel={formatCount}
            colorOf={(key) => MAGIC_COLORS[key]}
            columns={true}
        />
    );
}

/**
 * The most frequent illustrators
 *
 * @returns the panel
 */
export function CollectionArtistsPanel({ stats }: CollectionPanelProps) {
    const [t] = useTranslation("collection");
    return (
        <BucketPanel
            title={t("heading.artists")}
            hint={t("description.artists")}
            buckets={stats.artists}
            nameOf={(key) => key}
            long={true}
        />
    );
}

/**
 * The most frequent keywords
 *
 * @returns the panel
 */
export function CollectionKeywordsPanel({ stats }: CollectionPanelProps) {
    const [t] = useTranslation("collection");
    return (
        <BucketPanel
            title={t("heading.keywords")}
            hint={t("description.keywords")}
            buckets={stats.keywords}
            nameOf={(key) => key}
        />
    );
}

/**
 * How many copies are legal in each format
 *
 * @returns the panel
 */
export function CollectionFormatsPanel({ stats }: CollectionPanelProps) {
    const [t] = useTranslation("collection");
    const labels = useCollectionLabels();
    return (
        <BucketPanel
            title={t("heading.formats")}
            hint={t("description.formats")}
            buckets={largestFirst(stats.formats)}
            nameOf={labels.format}
            long={true}
        />
    );
}
