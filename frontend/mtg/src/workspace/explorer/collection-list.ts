import type { CollectionFolderResponse, CollectionOverviewResponse } from "src/api/generated";
import type { TreeNode } from "src/utils/folders";
import { filedList } from "src/workspace/explorer/filed-list";
import type { ExplorerSearch } from "src/workspace/explorer/search";

/** A Collection folder with what lies in it */
export type CollectionNode = TreeNode<CollectionFolderResponse, CollectionOverviewResponse>;

/** What the collection section of the Explorer lists, from top to bottom */
export type CollectionList = {
    /** The reader's folders */
    folders: Array<CollectionNode>;
    /** Their collections in no folder */
    loose: Array<CollectionOverviewResponse>;
    /** How many collections there are in all of it */
    hits: number;
};

/**
 * Sorts the collections a search leaves onto where the Explorer shows them
 *
 * @param collections the reader's collections
 * @param folders their folders
 * @param search the search
 *
 * @returns those on the shelf in the same order, without the cards of a Physical deck, and the
 *   folders; while searching only folders with a match in or below them
 */
export function collectionList(
    collections: Array<CollectionOverviewResponse>,
    folders: Array<CollectionFolderResponse>,
    search: ExplorerSearch,
): CollectionList {
    const found = collections.filter(({ collection }) => collection.deck == null && search.finds(collection.name));
    const { tree, loose } = filedList(folders, found, ({ collection }) => collection.folder ?? null, search);
    return { folders: tree, loose, hits: found.length };
}
