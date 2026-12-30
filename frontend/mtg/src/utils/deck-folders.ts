/**
 * The shelves decks are filed on.
 *
 * A deck lies in at most one folder and a folder in at most one other, so the
 * folders form a tree that, with the decks on no shelf, holds every deck
 * exactly once.
 */

import type { DeckFolderResponse, DeckOverviewResponse } from "src/api/generated";

/**
 * What a folder is called on screen
 *
 * The archive is the one folder the app made rather than the account: it
 * carries the name it was created under, and is shown under the app's own word
 * for it instead, in the language the page is running in.
 *
 * @param folder the folder
 * @param archive the app's word for the archive
 *
 * @returns the name to show
 */
export function folderLabel(folder: DeckFolderResponse, archive: string): string {
    return folder.kind === "Archive" ? archive : folder.name;
}

/** What stands for the decks on no shelf wherever a folder is named by its id */
export const UNFILED = "unfiled";

/** A folder and everything below it */
export type FolderNode = {
    /** The folder itself */
    folder: DeckFolderResponse;
    /** The folders it lies in, outermost first, itself last */
    path: Array<DeckFolderResponse>;
    /** The folders directly in it */
    children: Array<FolderNode>;
    /** The decks directly in it */
    decks: Array<DeckOverviewResponse>;
    /** The decks in it and in every folder below it */
    allDecks: Array<DeckOverviewResponse>;
};

/**
 * Sorts entries by the folder they lie in, keeping their order
 *
 * @param entries the entries
 * @param place names the folder of one, `null` for none
 *
 * @returns the entries per folder
 */
function grouped<T>(entries: Array<T>, place: (entry: T) => string | null): Map<string | null, Array<T>> {
    const groups = new Map<string | null, Array<T>>();
    for (const entry of entries) {
        const key = place(entry);
        const group = groups.get(key);
        if (group === undefined) groups.set(key, [entry]);
        else group.push(entry);
    }
    return groups;
}

/**
 * The folders as a tree, siblings in the order the service hands them over in
 *
 * A folder whose parent is not in the list stands at the top.
 *
 * @param folders the account's folders
 * @param decks the account's decks
 *
 * @returns the folders at the top, the archive last
 */
export function folderTree(folders: Array<DeckFolderResponse>, decks: Array<DeckOverviewResponse>): Array<FolderNode> {
    const known = new Set(folders.map((folder) => folder.uuid));
    const inside = grouped(folders, (folder) =>
        folder.parent != null && known.has(folder.parent) ? folder.parent : null,
    );
    const filed = grouped(decks, (overview) => overview.deck.folder ?? null);

    /**
     * Builds the folders lying in one place
     *
     * @param parent the folder they lie in, `null` for the top
     * @param above the path to that folder
     *
     * @returns the folders with everything below them
     */
    function build(parent: string | null, above: Array<DeckFolderResponse>): Array<FolderNode> {
        return (inside.get(parent) ?? []).map((folder) => {
            const path = [...above, folder];
            const children = build(folder.uuid, path);
            const own = filed.get(folder.uuid) ?? [];
            return {
                folder,
                path,
                children,
                decks: own,
                allDecks: [...own, ...children.flatMap((child) => child.allDecks)],
            };
        });
    }

    return build(null, []);
}

/**
 * Every folder of a tree, each followed by what lies in it
 *
 * @param nodes the folders at the top
 *
 * @returns the folders in reading order
 */
export function flattenTree(nodes: Array<FolderNode>): Array<FolderNode> {
    return nodes.flatMap((node) => [node, ...flattenTree(node.children)]);
}

/** A folder to pick from a list */
export type FolderOption = {
    /** The folder */
    folder: DeckFolderResponse;
    /** Its name behind those of the folders it lies in */
    label: string;
};

/**
 * What a folder is called together with the folders it lies in
 *
 * @param node the folder
 * @param archive the app's word for the archive
 *
 * @returns the names, outermost first
 */
export function pathLabel(node: FolderNode, archive: string): string {
    return node.path.map((folder) => folderLabel(folder, archive)).join(" / ");
}

/**
 * The folders as a flat list to pick from, in the order of the tree
 *
 * @param folders the account's folders
 * @param archive the app's word for the archive
 *
 * @returns every folder under its full path
 */
export function folderOptions(folders: Array<DeckFolderResponse>, archive: string): Array<FolderOption> {
    return flattenTree(folderTree(folders, [])).map((node) => ({
        folder: node.folder,
        label: pathLabel(node, archive),
    }));
}

/**
 * The folders another one can be put into
 *
 * Leaves out the archive, which holds no folders, and for an existing folder
 * itself and everything below it.
 *
 * @param folders the account's folders
 * @param moving the folder looking for a place, `null` for a new one
 *
 * @returns the folders on offer, under their full paths
 */
export function parentOptions(
    folders: Array<DeckFolderResponse>,
    moving: DeckFolderResponse | null,
): Array<FolderOption> {
    return flattenTree(folderTree(folders, []))
        .filter((node) => node.folder.kind !== "Archive")
        .filter((node) => !node.path.some((folder) => folder.uuid === moving?.uuid))
        .map((node) => ({ folder: node.folder, label: pathLabel(node, "") }));
}

/** Where something can be dropped: a folder's id, {@link UNFILED}, or `null` for the top */
export type FolderPlace = string | null;

/** A deck or a folder on its way into another folder */
export type Dragged = {
    /** Which of the two it is */
    kind: "deck" | "folder";
    /** Its id */
    uuid: string;
    /** The folder it lies in now, `null` for none */
    from: string | null;
};

/**
 * Whether dropping something in a place would move it there
 *
 * A folder goes neither into the archive, nor among the unfiled decks, nor
 * into itself or anything below it.
 *
 * @param dragged what is being dragged
 * @param place where it would land
 * @param folders the account's folders
 *
 * @returns whether the place takes it
 */
export function canDrop(dragged: Dragged, place: FolderPlace, folders: Array<DeckFolderResponse>): boolean {
    const into = place === UNFILED ? null : place;
    if (into === dragged.from) return false;
    if (dragged.kind === "deck") return true;
    if (place === UNFILED) return false;
    if (into === null) return true;

    const moving = folders.find((folder) => folder.uuid === dragged.uuid);
    return moving !== undefined && parentOptions(folders, moving).some((option) => option.folder.uuid === into);
}

/** One section of the search results: a folder and what was found in it */
export type FolderSection = {
    /** The folder, `null` for the decks on no shelf at all */
    node: FolderNode | null;
    /** The decks directly in it */
    decks: Array<DeckOverviewResponse>;
};

/**
 * Decks from all over the tree, sorted onto their shelves.
 *
 * The account's own folders come first, then the decks on no shelf, and the
 * archive closes the list. Folders without a deck of their own are left out.
 *
 * @param decks the decks to sort
 * @param folders the account's folders
 *
 * @returns one section per folder, and one for the unfiled decks
 */
export function byFolder(decks: Array<DeckOverviewResponse>, folders: Array<DeckFolderResponse>): Array<FolderSection> {
    const filed = flattenTree(folderTree(folders, decks)).map((node) => ({ node, decks: node.decks }));
    const loose = decks.filter((overview) => overview.deck.folder == null);

    return [
        ...filed.filter((section) => section.node.folder.kind !== "Archive"),
        { node: null, decks: loose },
        ...filed.filter((section) => section.node.folder.kind === "Archive"),
    ].filter((section) => section.decks.length > 0);
}
