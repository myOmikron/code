import type { DeckRole } from "src/api/generated";
import type { Place } from "src/workspace/places";
import { deckRights } from "src/utils/deck-rights";

/**
 * Where a deck opens: its cards, under the URL the reader's role leads to
 *
 * @param deckUuid the deck
 * @param role the reader's role on it
 *
 * @returns the place
 */
export function deckPlace(deckUuid: string, role: DeckRole): Place {
    const area = deckRights(role).edit ? "own" : "collaborating";
    return { block: "deck-cards", subject: { kind: "deck", area, id: deckUuid }, params: {}, tail: "" };
}
