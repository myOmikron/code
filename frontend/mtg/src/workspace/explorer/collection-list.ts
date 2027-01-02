import type { CollectionOverviewResponse } from "src/api/generated";
import type { ExplorerSearch } from "src/workspace/explorer/search";

/**
 * The collections a search leaves in the Explorer
 *
 * @param collections the reader's collections
 * @param search the search
 *
 * @returns those on the shelf in the same order, without the cards of a Physical deck
 */
export function collectionList(
    collections: Array<CollectionOverviewResponse>,
    search: ExplorerSearch,
): Array<CollectionOverviewResponse> {
    return collections.filter(({ collection }) => collection.deck == null && search.finds(collection.name));
}
