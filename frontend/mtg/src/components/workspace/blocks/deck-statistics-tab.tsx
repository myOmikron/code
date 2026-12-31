import { DeckTab } from "src/components/workspace/deck/deck-tab";
import { DeckStatisticsView } from "src/components/workspace/statistics/deck-statistics-view";

/**
 * What a deck is made of, in numbers, for everyone who sees the deck
 *
 * @returns the view
 */
export function DeckStatisticsTab() {
    return <DeckTab>{(open) => <DeckStatisticsView open={open} />}</DeckTab>;
}
