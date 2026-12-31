import { deckRights } from "src/utils/deck-rights";
import type { DeckRights } from "src/utils/deck-rights";
import type { BlockContext } from "src/workspace/building-block";

/**
 * The permission check of a building block that needs a right on its deck
 *
 * @param right the right, e.g. `owner` for the Deck history
 *
 * @returns the check for `offered`
 */
export function offeredTo(right: keyof DeckRights): (context: BlockContext) => boolean {
    return ({ subject, role }) => subject?.kind === "deck" && deckRights(role)[right];
}
