/** Where what is known about collections is kept */

import type { QueryKey } from "@tanstack/react-query";
import type { CardsQuery } from "src/workspace/collection/collection-source";
import { WORKSPACE_KEY } from "src/workspace/workspace-key";

/** What is known about one collection starts with this, its uuid follows */
export const COLLECTION_KEY = [WORKSPACE_KEY, "collection"];

/** What the Tabs of a collection read, each part by itself; `cards` is a page of its stacks */
export type CollectionPart = "head" | "cards" | "statistics" | "on-loan";

/** The lists of collections and their totals start with this */
export const COLLECTIONS_KEY = [WORKSPACE_KEY, "collections"];

/** The folders the collections lie in */
export const COLLECTION_FOLDERS_KEY = [WORKSPACE_KEY, "collection-folders"];

/** The card-wide tags of the Account */
export const TAGS_KEY = [WORKSPACE_KEY, "tags"];

/**
 * Where the queries about one collection are kept. What starts with it is read again after every
 * change.
 *
 * @param uuid the collection
 * @param part what is known about it, left out for all of it
 * @param query which page of its stacks, left out for all of them
 *
 * @returns the query key
 */
export function collectionKey(uuid: string, part?: CollectionPart, query?: CardsQuery): Array<unknown> {
    return [...COLLECTION_KEY, uuid, ...[part, query].filter((one) => one !== undefined)];
}

/**
 * Which page of its stacks a query about a collection reads
 *
 * @param queryKey the query key, see {@link collectionKey}
 *
 * @returns the page, `undefined` for a query about something else
 */
export function cardsQueryOf(queryKey: QueryKey): CardsQuery | undefined {
    const [part, query] = queryKey.slice(COLLECTION_KEY.length + 1) as [CollectionPart, CardsQuery | undefined];
    return part === "cards" ? query : undefined;
}
