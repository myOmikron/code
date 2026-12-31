import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { ChartPanel } from "src/components/charts/chart-card";
import { DeckAdvisorCombos } from "src/components/deck-advisor-combos";
import { DeckAdvisorConsistency } from "src/components/deck-advisor-consistency";
import { DeckAdvisorInteractionGrid } from "src/components/deck-advisor-interaction-grid";
import { DeckAdvisorLines } from "src/components/deck-advisor-lines";
import { DeckAdvisorState } from "src/components/deck-advisor-state";
import { DeckAdvisorUpdating } from "src/components/deck-advisor-updating";
import { useAdviceMoves } from "src/components/workspace/advisor/use-advice-moves";
import type { Advisor } from "src/components/workspace/advisor/use-advisor";
import { useDeckCombos } from "src/utils/use-deck-combos";
import { useDeckLines } from "src/utils/use-deck-lines";
import { useSuggestionCards } from "src/utils/use-suggestion-cards";
import { openCombos } from "src/workspace/deck/advice";

/** The properties for {@link AdvisorCombos} */
export type AdvisorCombosProps = {
    /** The deck's advisor */
    advisor: Advisor;
};

/**
 * The combos a deck holds and those one card short; for a cEDH deck also its lines, its interaction
 * and what its opening hands hold
 *
 * @returns the view
 */
export function AdvisorCombos({ advisor }: AdvisorCombosProps) {
    const { open, query, shown, analysis } = advisor;
    const { cards } = open;
    const [t] = useTranslation("advisor");
    const asked = shown ?? query;
    const combos = useDeckCombos(asked.deck, asked.names, asked.excluded, shown !== null);
    const lines = useDeckLines(asked.deck, asked.speed, asked.excluded, shown !== null);
    const report = analysis.data;

    const listed = useMemo(() => (combos.data === null ? null : openCombos(combos.data, cards)), [combos.data, cards]);
    const names = useMemo(
        () =>
            combos.data === null
                ? []
                : [
                      ...new Set([...combos.data.complete, ...combos.data.one_short].flatMap((one) => one.card_names)),
                  ].sort(),
        [combos.data],
    );
    const lookup = useSuggestionCards(names);
    const actions = useAdviceMoves(advisor, lookup.cards);
    const parked = useMemo(
        () => new Set(cards.filter((entry) => entry.zone === "Maybe").flatMap((entry) => entry.card?.oracle_id ?? [])),
        [cards],
    );
    const missing = (name: string, oracleId: string) => ({
        name,
        oracle_id: oracleId,
        type_line: lookup.cards.get(name)?.typeLine ?? "",
    });

    return (
        <>
            {lines.data !== null && (
                <ChartPanel title={t("heading.lines")}>
                    <DeckAdvisorLines report={lines.data} />
                </ChartPanel>
            )}
            {advisor.cedh && report?.interaction_grid != null && (
                <ChartPanel title={t("heading.interaction-grid")}>
                    <DeckAdvisorInteractionGrid grid={report.interaction_grid} />
                </ChartPanel>
            )}
            {advisor.cedh && report?.cedh_stats != null && (
                <ChartPanel title={t("heading.consistency")}>
                    <DeckAdvisorConsistency
                        stats={report.cedh_stats}
                        deckSize={report.deck_size}
                        completeLines={lines.data?.lines.filter((line) => line.complete)}
                    />
                </ChartPanel>
            )}
            {listed === null ? (
                <DeckAdvisorState state={combos.state} />
            ) : (
                <div aria-busy={combos.stale} className={"relative"}>
                    {combos.stale && <DeckAdvisorUpdating />}
                    <DeckAdvisorCombos
                        combos={listed}
                        cards={lookup.cards}
                        cardsState={lookup.state}
                        onRetryCards={lookup.retry}
                        onAdd={(name, oracleId) => actions.add(missing(name, oracleId))}
                        onAddToMaybe={(name, oracleId) => actions.park(missing(name, oracleId))}
                        maybeOracles={parked}
                        busyOracle={null}
                    />
                </div>
            )}
        </>
    );
}
