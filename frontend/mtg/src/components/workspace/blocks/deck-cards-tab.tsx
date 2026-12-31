import { DeckCards } from "src/components/workspace/deck/deck-cards";
import { TabDeckView } from "src/components/workspace/deck/tab-deck-view";
import { useTabDeck } from "src/components/workspace/deck/use-open-deck";
import { deckKey } from "src/workspace/deck/deck-key";

/**
 * The cards of a deck: to look at, and to build for a reader who may
 *
 * @returns the view
 */
export function DeckCardsTab() {
    return <TabDeckView deck={useTabDeck()}>{(open) => <DeckCards key={deckKey(open.ref)} open={open} />}</TabDeckView>;
}
