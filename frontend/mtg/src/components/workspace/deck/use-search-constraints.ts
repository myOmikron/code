import { useTranslation } from "react-i18next";
import type { DeckZone } from "src/api/generated";
import type { SearchConstraint } from "src/components/card-search-panel";
import { useDeckLabels } from "src/components/deck-labels";
import type { DeckReading } from "src/components/workspace/deck/use-deck-reading";
import { canBeCommander } from "src/utils/commander";
import { deckRuleZero } from "src/utils/deck-rules";
import type { Printing } from "src/utils/scryfall";
import type { OpenDeck } from "src/workspace/deck/deck-store";

/**
 * What a card search for a deck is held to: its format, its colours, and what may lead it
 *
 * @param open the deck
 * @param reading the deck read against its format
 * @param zone the zone the cards go into
 *
 * @returns the constraints, for the chips of the search
 */
export function useSearchConstraints(open: OpenDeck, reading: DeckReading, zone: DeckZone): Array<SearchConstraint> {
    const [t] = useTranslation("deck");
    const labels = useDeckLabels();
    const { format } = open.deck;
    const colors = reading.identity === null ? null : reading.identity.join("") || "C";
    const constraints: Array<SearchConstraint> = [
        {
            key: "format",
            label: t("label.constraint-format", { format: labels.format(format) }),
            query: deckRuleZero(open.deck).banned ? `(f:${format} or banned:${format})` : `f:${format}`,
        },
    ];
    if (colors !== null) {
        constraints.push({
            key: "identity",
            label: t("label.constraint-identity", { colors }),
            query: `id<=${colors.toLowerCase()}`,
        });
    }
    if (format !== "commander") return constraints;
    if (zone === "Commander") {
        constraints.push({
            key: "commander",
            label: t("label.constraint-commander"),
            query: "is:commander",
            exclude: (printing: Printing) => !canBeCommander(printing),
            fixed: true,
        });
    }
    constraints.push({ key: "edhrec", label: t("label.constraint-edhrec"), query: "sort:edhrec" });
    return constraints;
}
