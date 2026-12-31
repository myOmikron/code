import { EmptyState } from "components";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { RARITY_COLORS } from "src/components/charts/colors";
import { useDeckLabels } from "src/components/deck-labels";
import type { ReadyDeck } from "src/components/workspace/deck/use-open-deck";
import { BalancePanel } from "src/components/workspace/statistics/balance-panel";
import {
    KeyFigures,
    ManaSourcesPanel,
    manaBalanceOf,
    TagsPanel,
    ValuablePanel,
} from "src/components/workspace/statistics/composition-panels";
import { OpeningHandPanel, ThinSupportPanel } from "src/components/workspace/statistics/opening-hand-panel";
import { SplitPanel } from "src/components/workspace/statistics/split-panel";
import { StatSections } from "src/components/workspace/statistics/stat-sections";
import { deckOdds } from "src/utils/deck-odds";
import { commanderColors, letters } from "src/utils/deck-rules";
import { DECK_SPLITS, MANA_CURVE_CAP, UNTAGGED, deckStats } from "src/utils/deck-stats";

/** The splits of the card types: by type each part would hold a single bar */
const TYPE_SPLITS = DECK_SPLITS.filter((split) => split !== "types");

/** The properties for {@link DeckStatisticsView} */
export type DeckStatisticsViewProps = {
    /** The deck */
    open: ReadyDeck;
};

/**
 * What a deck is made of and what it is likely to do, in the shape of the Tab
 *
 * @returns the view
 */
export function DeckStatisticsView({ open }: DeckStatisticsViewProps) {
    const { deck, cards, tags, rights, ref } = open;
    const [t] = useTranslation("deck");
    const labels = useDeckLabels();
    const allowed = deck.allowed_color_identity;
    const { stats, odds } = useMemo(() => {
        const colors =
            allowed == null ? commanderColors(cards.filter((card) => card.zone === "Commander")) : letters(allowed);
        return { stats: deckStats(cards, colors, tags), odds: deckOdds(cards, colors, tags) };
    }, [cards, tags, allowed]);

    if (stats.totalCards === 0) {
        return (
            <EmptyState
                variant={"bare"}
                title={t("heading.no-statistics")}
                description={t("description.no-statistics")}
            />
        );
    }

    const cardCount = (count: number) => t("label.cards-count", { count });
    const capped = String(MANA_CURVE_CAP);
    const draws = odds.opening.deckSize > 0;
    return (
        <StatSections
            name={"deck"}
            sections={[
                { id: "figures", size: "band", content: <KeyFigures stats={stats} /> },
                {
                    id: "curve",
                    size: "big",
                    content: (
                        <SplitPanel
                            id={"curve"}
                            title={t("heading.mana-curve")}
                            hint={
                                stats.eminence
                                    ? `${t("description.mana-curve")} ${t("description.curve-eminence")}`
                                    : t("description.mana-curve")
                            }
                            chart={stats.manaCurveSplit}
                            tags={tags}
                            countLabel={cardCount}
                            labelOf={(key) => (key === capped ? `${key}+` : key)}
                            nameOf={(key) =>
                                key === capped
                                    ? t("label.mana-value-cap", { value: key })
                                    : t("label.mana-value", { value: key })
                            }
                        />
                    ),
                },
                manaBalanceOf(stats).length > 0 && {
                    id: "sources",
                    content: <ManaSourcesPanel stats={stats} />,
                },
                draws && {
                    id: "hand",
                    content: (
                        <OpeningHandPanel
                            mulliganKey={ref.area === "own" ? ref.id : `${ref.area}:${ref.id}`}
                            odds={odds}
                            tags={tags}
                        />
                    ),
                },
                {
                    id: "types",
                    content: (
                        <SplitPanel
                            id={"types"}
                            title={t("heading.types")}
                            chart={stats.typesSplit}
                            tags={tags}
                            splits={TYPE_SPLITS}
                            rows={true}
                            countLabel={cardCount}
                            labelOf={(key) => labels.type(key)}
                        />
                    ),
                },
                stats.tagStats.some((row) => row.key !== UNTAGGED && row.cards > 0) && {
                    id: "tags",
                    content: <TagsPanel stats={stats} tags={tags} />,
                },
                rights.edit && { id: "balance", content: <BalancePanel open={open} /> },
                draws && { id: "support", content: <ThinSupportPanel odds={odds} /> },
                {
                    id: "pips",
                    content: (
                        <SplitPanel
                            id={"pips"}
                            title={t("heading.pips")}
                            hint={t("description.pips")}
                            chart={stats.pipsSplit}
                            tags={tags}
                            pips={true}
                            countLabel={(count) => t("label.pips-count", { count })}
                            labelOf={(key) => labels.color(key)}
                        />
                    ),
                },
                stats.topCards.length > 0 && { id: "valuable", content: <ValuablePanel stats={stats} /> },
                {
                    id: "rarity",
                    content: (
                        <SplitPanel
                            id={"rarity"}
                            title={t("heading.rarity")}
                            chart={stats.raritiesSplit}
                            tags={tags}
                            rows={true}
                            countLabel={cardCount}
                            labelOf={(key) => key}
                            colorOf={(key) => RARITY_COLORS[key]}
                        />
                    ),
                },
            ]}
        />
    );
}
