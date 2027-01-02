/**
 * The shelves decks are filed on: {@link "src/utils/folders"} for decks, whose
 * folders include the archive.
 */

import type { DeckFolderResponse, DeckOverviewResponse } from "src/api/generated";
import * as shared from "src/utils/folders";
import type { FolderPlace, TreeNode } from "src/utils/folders";

export { UNFILED, flattenTree, folderLabel, folderOptions, parentOptions, pathLabel } from "src/utils/folders";
export type { FolderPlace } from "src/utils/folders";

/** A folder and everything below it */
export type FolderNode = Omit<TreeNode<DeckFolderResponse, DeckOverviewResponse>, "children"> & {
    /** The folders directly in it */
    children: Array<FolderNode>;
    /** The decks directly in it */
    decks: Array<DeckOverviewResponse>;
    /** The decks in it and in every folder below it */
    allDecks: Array<DeckOverviewResponse>;
};

/** A deck or a folder on its way into another folder */
export type Dragged = shared.Dragged<"deck">;

/** One section of the search results: a folder and what was found in it */
export type FolderSection = {
    /** The folder, `null` for the decks on no shelf at all */
    node: FolderNode | null;
    /** The decks directly in it */
    decks: Array<DeckOverviewResponse>;
};

/**
 * Names the folder a deck lies in
 *
 * @param overview the deck
 *
 * @returns the folder's id, `null` for none
 */
function folderOf(overview: DeckOverviewResponse): string | null {
    return overview.deck.folder ?? null;
}

/**
 * Names a folder's entries after what they are
 *
 * @param node the folder
 *
 * @returns the folder with its decks
 */
function withDecks(node: TreeNode<DeckFolderResponse, DeckOverviewResponse>): FolderNode {
    return { ...node, children: node.children.map(withDecks), decks: node.entries, allDecks: node.allEntries };
}

/**
 * The folders as a tree, siblings in the order the service hands them over in
 *
 * @param folders the account's folders
 * @param decks the account's decks
 *
 * @returns the folders at the top, the archive last
 */
export function folderTree(folders: Array<DeckFolderResponse>, decks: Array<DeckOverviewResponse>): Array<FolderNode> {
    return shared.buildTree(folders, decks, folderOf).map(withDecks);
}

/**
 * Whether dropping a deck or a deck folder in a place would move it there
 *
 * @param dragged what is being dragged
 * @param place where it would land
 * @param folders the account's folders
 *
 * @returns whether the place takes it
 */
export function canDrop(dragged: Dragged, place: FolderPlace, folders: Array<DeckFolderResponse>): boolean {
    return shared.canDrop("deck", dragged, place, folders);
}

/**
 * Decks from all over the tree, sorted onto their shelves, the archive last
 *
 * @param decks the decks to sort
 * @param folders the account's folders
 *
 * @returns one section per folder, and one for the unfiled decks
 */
export function byFolder(decks: Array<DeckOverviewResponse>, folders: Array<DeckFolderResponse>): Array<FolderSection> {
    return shared.byFolder(folders, decks, folderOf).map(({ node, entries }) => ({
        node: node === null ? null : withDecks(node),
        decks: entries,
    }));
}
