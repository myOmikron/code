import { EmptyState } from "components";
import { useTranslation } from "react-i18next";
import {
    CollectionArtistsPanel,
    CollectionColorsPanel,
    CollectionConditionPanel,
    CollectionCurvePanel,
    CollectionFigures,
    CollectionFinishPanel,
    CollectionFormatsPanel,
    CollectionKeywordsPanel,
    CollectionPipsPanel,
    CollectionRarityPanel,
    CollectionSetsPanel,
    CollectionSpreadPanel,
    CollectionTypesPanel,
    CollectionValuablePanel,
    CollectionValuesPanel,
} from "src/components/workspace/statistics/collection-panels";
import type { CollectionPanelProps } from "src/components/workspace/statistics/collection-panels";
import { PurchasePanel } from "src/components/workspace/statistics/purchase-panel";
import { StatSections } from "src/components/workspace/statistics/stat-sections";
import { TimelinePanel } from "src/components/workspace/statistics/timeline-panel";
import { YearsPanel } from "src/components/workspace/statistics/years-panel";
import type { Bucket } from "src/utils/collection-stats";

/**
 * Whether there is something to draw
 *
 * @param buckets the buckets
 *
 * @returns whether one holds a copy
 */
function filled(buckets: Array<Bucket>): boolean {
    return buckets.some((bucket) => bucket.cards > 0);
}

/**
 * What a collection is made of, the most telling sections first
 *
 * @returns the sections
 */
export function CollectionSections({ stats }: CollectionPanelProps) {
    const [t] = useTranslation("collection");

    if (stats.totalCards === 0) {
        return (
            <EmptyState
                variant={"bare"}
                title={t("heading.no-statistics")}
                description={t("description.no-statistics")}
            />
        );
    }

    return (
        <StatSections
            name={"collection"}
            sections={[
                { id: "figures", size: "band", content: <CollectionFigures stats={stats} /> },
                stats.timeline.length > 0 && {
                    id: "timeline",
                    size: "big",
                    content: <TimelinePanel timeline={stats.timeline} />,
                },
                stats.topCards.length > 0 && { id: "valuable", content: <CollectionValuablePanel stats={stats} /> },
                filled(stats.colorIdentity) && { id: "colors", content: <CollectionColorsPanel stats={stats} /> },
                filled(stats.types) && { id: "types", content: <CollectionTypesPanel stats={stats} /> },
                filled(stats.rarities) && { id: "rarity", content: <CollectionRarityPanel stats={stats} /> },
                filled(stats.sets) && { id: "sets", content: <CollectionSetsPanel stats={stats} /> },
                filled(stats.conditions) && { id: "condition", content: <CollectionConditionPanel stats={stats} /> },
                filled(stats.finishes) && { id: "finish", content: <CollectionFinishPanel stats={stats} /> },
                filled(stats.valueBuckets) && { id: "values", content: <CollectionValuesPanel stats={stats} /> },
                stats.pricePoints.length > 0 && {
                    id: "purchase",
                    content: <PurchasePanel points={stats.pricePoints} />,
                },
                filled(stats.manaCurve) && { id: "curve", content: <CollectionCurvePanel stats={stats} /> },
                filled(stats.colorSpread) && { id: "spread", content: <CollectionSpreadPanel stats={stats} /> },
                filled(stats.pips) && { id: "pips", content: <CollectionPipsPanel stats={stats} /> },
                filled(stats.years) && { id: "years", content: <YearsPanel years={stats.years} /> },
                filled(stats.artists) && { id: "artists", content: <CollectionArtistsPanel stats={stats} /> },
                filled(stats.keywords) && { id: "keywords", content: <CollectionKeywordsPanel stats={stats} /> },
                filled(stats.formats) && {
                    id: "formats",
                    size: "wide",
                    content: <CollectionFormatsPanel stats={stats} />,
                },
            ]}
        />
    );
}
