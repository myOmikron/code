import { DeckCards } from "src/components/workspace/deck/deck-cards";
import { TabDeckView } from "src/components/workspace/deck/tab-deck-view";
import { useTabDeck } from "src/components/workspace/deck/use-open-deck";

/**
 * The cards of a deck: to look at, and to build for a reader who may
 *
 * @returns the view
 */
export function DeckCardsTab() {
    return <TabDeckView deck={useTabDeck()}>{(open) => <DeckCards open={open} />}</TabDeckView>;
}
