import type { DeckCardResponse } from "src/api/generated";
import type { PickedCard } from "src/workspace/workspace-store";

/**
 * The Deck entry behind a picked card. The server may have given it another id since, and a change
 * of printing or zone may have folded it into another entry of the same card.
 *
 * @param cards the deck's entries
 * @param picked the picked card
 *
 * @returns the entry, `null` for a card from a search and for one that left the deck
 */
export function pickedEntry(cards: Array<DeckCardResponse>, picked: PickedCard): DeckCardResponse | null {
    if (picked.entry === null) return null;
    return (
        cards.find((card) => card.uuid === picked.entry) ??
        cards.find((card) => card.printing === picked.printing) ??
        cards.find((card) => picked.name !== null && card.card?.name === picked.name) ??
        null
    );
}
