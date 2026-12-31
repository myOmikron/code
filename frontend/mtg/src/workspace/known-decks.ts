import type { DeckOverviewResponse, DeckRole, SharedWithMeDeckResponse } from "src/api/generated";
import type { SubjectRef } from "src/workspace/subjects";

/** A deck from the reader's lists */
export type KnownDeck = {
    /** The deck */
    uuid: string;
    /** Its name */
    name: string;
    /** The reader's role on it */
    role: DeckRole;
    /** Whose deck it is, `null` for the reader's own */
    owner: string | null;
    /** Everything the lists say about it */
    overview: DeckOverviewResponse;
};

/**
 * Every deck the reader has a role on
 *
 * @param own the decks they built
 * @param shared the decks others share with them
 *
 * @returns the decks, the own ones first
 */
export function knownDecks(
    own: Array<DeckOverviewResponse>,
    shared: Array<SharedWithMeDeckResponse>,
): Array<KnownDeck> {
    return [
        ...own.map((overview): KnownDeck => ({
            uuid: overview.deck.uuid,
            name: overview.deck.name,
            role: "Owner",
            owner: null,
            overview,
        })),
        ...shared.map(({ overview, level, owner_username }): KnownDeck => ({
            uuid: overview.deck.uuid,
            name: overview.deck.name,
            role: level,
            owner: owner_username,
            overview,
        })),
    ];
}

/**
 * The decks and collections of Tabs that may be gone, so that the server has to be asked
 *
 * @param refs what the Tabs show
 * @param known the decks the reader has a role on
 *
 * @returns those that belong to the reader or were shared with them by name, but are not listed
 */
export function doubtful(refs: Array<SubjectRef>, known: Array<KnownDeck>): Array<SubjectRef> {
    const listed = new Set(known.map((deck) => deck.uuid));
    return refs.filter(
        (ref) => (ref.area === "own" || ref.area === "collaborating") && !(ref.kind === "deck" && listed.has(ref.id)),
    );
}
