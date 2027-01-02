import { buildTree, searchedTree } from "src/utils/folders";
import type { FiledFolder, FolderOf, TreeNode } from "src/utils/folders";
import type { ExplorerSearch } from "src/workspace/explorer/search";

/** What a section of the Explorer shows of the things of one kind and their folders */
export type FiledList<F extends FiledFolder, T> = {
    /** The folders at the top */
    tree: Array<TreeNode<F, T>>;
    /** What lies in no folder, or in one that is not there */
    loose: Array<T>;
};

/**
 * Sorts what a search left of one kind onto its folders
 *
 * @param folders the folders of the kind
 * @param found what the search left
 * @param folderOf names the folder of one
 * @param search the search
 *
 * @returns the folders, while searching only those with a match in or below them, and the rest
 */
export function filedList<F extends FiledFolder, T>(
    folders: Array<F>,
    found: Array<T>,
    folderOf: FolderOf<T>,
    search: ExplorerSearch,
): FiledList<F, T> {
    const known = new Set(folders.map(({ uuid }) => uuid));
    const knownFolderOf = (entry: T) => {
        const folder = folderOf(entry);
        return folder !== null && known.has(folder) ? folder : null;
    };
    return {
        tree: searchedTree(buildTree(folders, found, knownFolderOf), search.active),
        loose: found.filter((entry) => knownFolderOf(entry) === null),
    };
}
