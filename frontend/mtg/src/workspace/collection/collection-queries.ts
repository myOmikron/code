/** What is known about collections besides their cards, kept once for every Tab that shows it */

import { queryOptions } from "@tanstack/react-query";
import { Api } from "src/api/api";
import {
    COLLECTIONS_KEY,
    COLLECTION_FOLDERS_KEY,
    TAGS_KEY,
    collectionKey,
} from "src/workspace/collection/collection-key";

/** The reader's collections, each with its count and its value */
export const collectionsQuery = queryOptions({
    queryKey: [...COLLECTIONS_KEY, "own"],
    queryFn: async () => Api.collections.list(),
});

/** How many cards lie in all collections, and what they are worth */
export const collectionTotalsQuery = queryOptions({
    queryKey: [...COLLECTIONS_KEY, "totals"],
    queryFn: async () => Api.collections.totals(),
});

/** The folders the reader files collections in */
export const collectionFoldersQuery = queryOptions({
    queryKey: COLLECTION_FOLDERS_KEY,
    queryFn: async () => (await Api.collectionFolders.list()).folders,
});

/** The card-wide tags */
export const tagsQuery = queryOptions({
    queryKey: TAGS_KEY,
    queryFn: async () => (await Api.tags.list()).tags,
});

/**
 * What a collection is: its name, its mark and who sees it
 *
 * @param uuid the collection
 *
 * @returns the query, which answers `null` when it is gone
 */
export function collectionHeadQuery(uuid: string) {
    return queryOptions({
        queryKey: collectionKey(uuid, "head"),
        queryFn: async () => Api.collections.getIfThere(uuid),
    });
}

/**
 * What the statistics count of a collection
 *
 * @param uuid the collection
 *
 * @returns the query, which answers `null` when it is gone
 */
export function collectionStatisticsQuery(uuid: string) {
    return queryOptions({
        queryKey: collectionKey(uuid, "statistics"),
        queryFn: async () => Api.collections.statisticsIfThere(uuid),
    });
}

/**
 * The cards of a collection that are in Physical decks
 *
 * @param uuid the collection
 *
 * @returns the query, which answers `null` when it is gone
 */
export function collectionOnLoanQuery(uuid: string) {
    return queryOptions({
        queryKey: collectionKey(uuid, "on-loan"),
        queryFn: async () => (await Api.collections.onLoanIfThere(uuid))?.loans ?? null,
    });
}
