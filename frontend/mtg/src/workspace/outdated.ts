/**
 * What has to be read again once something changed that others show as well. What is on screen is
 * read at once, everything else when it shows the next time.
 */

import type { Query, QueryClient } from "@tanstack/react-query";
import {
    COLLECTIONS_KEY,
    COLLECTION_FOLDERS_KEY,
    COLLECTION_KEY,
    TAGS_KEY,
    collectionKey,
} from "src/workspace/collection/collection-key";
import { DECK_KEY, readDeckQueryKey } from "src/workspace/deck/deck-key";
import type { DeckPart } from "src/workspace/deck/deck-key";
import { WORKSPACE_KEY } from "src/workspace/workspace-key";

/** What a deck knows about the collections, which changes with them */
const ABOUT_COLLECTIONS: Array<DeckPart> = ["sourcing", "deviation", "values"];

/**
 * Outdates parts of what is known about every deck
 *
 * @param client keeps what was read
 * @param parts the parts
 * @param except the deck that reads itself again, see `deckKey`
 *
 * @returns resolves once what is on screen was read again
 */
function outdateDecks(client: QueryClient, parts: Array<DeckPart>, except?: string): Promise<void> {
    return client.invalidateQueries({
        queryKey: DECK_KEY,
        predicate: ({ queryKey }) => {
            const { deck, part } = readDeckQueryKey(queryKey);
            return part !== undefined && parts.includes(part) && deck !== except;
        },
    });
}

/**
 * Outdates where cards lie, after some went from a collection into a Physical deck or back: the
 * collections, their lists, and what every deck says about its cards
 *
 * @param client keeps what was read
 * @param except the deck that reads itself again, see `deckKey`
 *
 * @returns resolves once what is on screen was read again
 */
export async function outdateCollections(client: QueryClient, except?: string): Promise<void> {
    await Promise.all([
        client.invalidateQueries({ queryKey: COLLECTION_KEY }),
        client.invalidateQueries({ queryKey: COLLECTIONS_KEY }),
        outdateDecks(client, ABOUT_COLLECTIONS, except),
    ]);
}

/**
 * Outdates what a collection is, apart from its cards: after it was renamed, shared or filed elsewhere
 *
 * @param client keeps what was read
 * @param uuid the collection
 *
 * @returns resolves once what is on screen was read again
 */
export async function outdateCollectionHead(client: QueryClient, uuid: string): Promise<void> {
    await Promise.all([
        client.invalidateQueries({ queryKey: collectionKey(uuid, "head") }),
        client.invalidateQueries({ queryKey: COLLECTIONS_KEY }),
    ]);
}

/**
 * Outdates the folders of the collections, and what says which of them a collection lies in
 *
 * @param client keeps what was read
 *
 * @returns resolves once what is on screen was read again
 */
export async function outdateCollectionFolders(client: QueryClient): Promise<void> {
    await Promise.all([
        client.invalidateQueries({ queryKey: COLLECTION_FOLDERS_KEY }),
        client.invalidateQueries({ queryKey: COLLECTIONS_KEY }),
        client.invalidateQueries({
            queryKey: COLLECTION_KEY,
            predicate: ({ queryKey }) => queryKey[COLLECTION_KEY.length + 1] === "head",
        }),
    ]);
}

/**
 * Outdates what every deck says about the collections
 *
 * @param client keeps what was read
 *
 * @returns resolves once what is on screen was read again
 */
export function outdateSourcing(client: QueryClient): Promise<void> {
    return outdateDecks(client, ABOUT_COLLECTIONS);
}

/**
 * Outdates the card-wide tags: the tags themselves and the cards of every deck and collection
 *
 * @param client keeps what was read
 * @param except the deck that reads itself again, see `deckKey`
 * @param isCurrent what is known about a collection that shows the change already
 *
 * @returns resolves once what is on screen was read again
 */
export async function outdateTags(
    client: QueryClient,
    except?: string,
    isCurrent: (query: Query) => boolean = () => false,
): Promise<void> {
    await Promise.all([
        client.invalidateQueries({ queryKey: TAGS_KEY }),
        client.invalidateQueries({ queryKey: COLLECTION_KEY, predicate: (query) => !isCurrent(query) }),
        outdateDecks(client, ["content"], except),
    ]);
}

/**
 * Outdates the lists of decks
 *
 * @param client keeps what was read
 *
 * @returns resolves once what is on screen was read again
 */
export function outdateDeckLists(client: QueryClient): Promise<void> {
    return client.invalidateQueries({ queryKey: [WORKSPACE_KEY, "decks"] });
}
