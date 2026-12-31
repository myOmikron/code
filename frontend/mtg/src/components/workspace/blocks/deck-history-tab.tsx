import { DeckTab } from "src/components/workspace/deck/deck-tab";
import { DeckHistoryView } from "src/components/workspace/history/deck-history-view";

/**
 * The Deck history of a deck, for its owner
 *
 * @returns the view
 */
export function DeckHistoryTab() {
    return (
        <DeckTab needs={"owner"}>
            {(open) => (open.own === null ? null : <DeckHistoryView open={open} own={open.own} />)}
        </DeckTab>
    );
}
