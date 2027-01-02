/**
 * Folders that things are filed in, whatever the things are.
 *
 * A thing lies in at most one folder and a folder in at most one other, so the
 * folders form a tree that, with the things in no folder, holds every thing
 * exactly once. Each kind of thing has folders of its own.
 */

/** A folder of any kind */
export type FiledFolder = {
    /** Its id */
    uuid: string;
    /** What it was called by whoever made it */
    name: string;
    /** The folder it lies in, missing for one at the top */
    parent?: string | null;
    /** `"Archive"` for the one folder the app made itself, where a kind has one */
    kind?: string;
};

/** Writes the folders of one kind */
export type FolderWrites = {
    /** Makes a folder in another one, `null` for the top */
    create: (name: string, parent: string | null) => Promise<unknown>;
    /** Calls a folder something else */
    rename: (uuid: string, name: string) => Promise<unknown>;
    /** Puts a folder with everything in it into another one, `null` for the top */
    setParent: (uuid: string, parent: string | null) => Promise<unknown>;
    /** Deletes a folder; what lies in it moves one level up */
    delete: (uuid: string) => Promise<unknown>;
};

/** Names the folder an entry lies in, `null` for none */
export type FolderOf<T> = (entry: T) => string | null;

/** A folder and everything below it */
export type TreeNode<F extends FiledFolder, T> = {
    /** The folder itself */
    folder: F;
    /** The folders it lies in, outermost first, itself last */
    path: Array<F>;
    /** The folders directly in it */
    children: Array<TreeNode<F, T>>;
    /** What lies directly in it */
    entries: Array<T>;
    /** What lies in it and in every folder below it */
    allEntries: Array<T>;
};

/**
 * Sorts entries by the folder they lie in, keeping their order
 *
 * @param entries the entries
 * @param folderOf names the folder of one
 *
 * @returns the entries per folder
 */
function grouped<T>(entries: Array<T>, folderOf: FolderOf<T>): Map<string | null, Array<T>> {
    const groups = new Map<string | null, Array<T>>();
    for (const entry of entries) {
        const key = folderOf(entry);
        const group = groups.get(key);
        if (group === undefined) groups.set(key, [entry]);
        else group.push(entry);
    }
    return groups;
}

/**
 * The folders as a tree, siblings in the order they are handed over in
 *
 * A folder whose parent is not in the list stands at the top.
 *
 * @param folders the folders of one kind
 * @param entries the things filed in them
 * @param folderOf names the folder of one
 *
 * @returns the folders at the top
 */
export function buildTree<F extends FiledFolder, T>(
    folders: Array<F>,
    entries: Array<T>,
    folderOf: FolderOf<T>,
): Array<TreeNode<F, T>> {
    const known = new Set(folders.map((folder) => folder.uuid));
    const inside = grouped(folders, (folder) =>
        folder.parent != null && known.has(folder.parent) ? folder.parent : null,
    );
    const filed = grouped(entries, folderOf);

    /**
     * Builds the folders lying in one place
     *
     * @param parent the folder they lie in, `null` for the top
     * @param above the path to that folder
     *
     * @returns the folders with everything below them
     */
    function build(parent: string | null, above: Array<F>): Array<TreeNode<F, T>> {
        return (inside.get(parent) ?? []).map((folder) => {
            const path = [...above, folder];
            const children = build(folder.uuid, path);
            const own = filed.get(folder.uuid) ?? [];
            return {
                folder,
                path,
                children,
                entries: own,
                allEntries: [...own, ...children.flatMap((child) => child.allEntries)],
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
export function flattenTree<N extends { children: Array<N> }>(nodes: Array<N>): Array<N> {
    return nodes.flatMap((node) => [node, ...flattenTree(node.children)]);
}

/** What stands for the things in no folder wherever a folder is named by its id */
export const UNFILED = "unfiled";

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
export function folderLabel(folder: FiledFolder, archive: string): string {
    return folder.kind === "Archive" ? archive : folder.name;
}

/** A folder to pick from a list */
export type FolderOption<F extends FiledFolder> = {
    /** The folder */
    folder: F;
    /** Its name behind those of the folders it lies in */
    label: string;
};

/** What a path is read from */
export type Placed = {
    /** The folders it lies in, outermost first, itself last */
    path: Array<FiledFolder>;
};

/**
 * What a folder is called together with the folders it lies in
 *
 * @param node the folder
 * @param archive the app's word for the archive
 *
 * @returns the names, outermost first
 */
export function pathLabel(node: Placed, archive: string): string {
    return node.path.map((folder) => folderLabel(folder, archive)).join(" / ");
}

/**
 * The folders as a flat list to pick from, in the order of the tree
 *
 * @param folders the folders of one kind
 * @param archive the app's word for the archive
 *
 * @returns every folder under its full path
 */
export function folderOptions<F extends FiledFolder>(folders: Array<F>, archive: string): Array<FolderOption<F>> {
    return flattenTree(buildTree(folders, [], () => null)).map((node) => ({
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
 * @param folders the folders of one kind
 * @param moving the folder looking for a place, `null` for a new one
 *
 * @returns the folders on offer, under their full paths
 */
export function parentOptions<F extends FiledFolder>(folders: Array<F>, moving: F | null): Array<FolderOption<F>> {
    return flattenTree(buildTree(folders, [], () => null))
        .filter((node) => node.folder.kind !== "Archive")
        .filter((node) => !node.path.some((folder) => folder.uuid === moving?.uuid))
        .map((node) => ({ folder: node.folder, label: pathLabel(node, "") }));
}

/** Where something can be dropped: a folder's id, {@link UNFILED}, or `null` for the top */
export type FolderPlace = string | null;

/** Something on its way into another folder: a thing of one kind, or one of its folders */
export type Dragged<Thing extends string> = {
    /** Which of the two it is */
    kind: Thing | "folder";
    /** Its id */
    uuid: string;
    /** The folder it lies in now, `null` for none */
    from: string | null;
};

/** Puts a thing of one kind or one of its folders into a folder, `null` for none */
export type MoveIntoFolder<Thing extends string> = (
    item: Pick<Dragged<Thing>, "kind" | "uuid">,
    into: string | null,
) => Promise<void>;

/**
 * Whether dropping something in a place of one kind's tree would move it there
 *
 * The tree takes only its own things and folders. A folder goes neither into
 * the archive, nor among the unfiled things, nor into itself or anything below
 * it.
 *
 * @param holds the kind of thing filed in the tree
 * @param dragged what is being dragged
 * @param place where it would land
 * @param folders the folders of the tree
 *
 * @returns whether the place takes it
 */
export function canDrop<Thing extends string>(
    holds: Thing,
    dragged: Dragged<string>,
    place: FolderPlace,
    folders: Array<FiledFolder>,
): boolean {
    const into = place === UNFILED ? null : place;
    if (into === dragged.from) return false;
    if (into !== null && !folders.some((folder) => folder.uuid === into)) return false;
    if (dragged.kind === holds) return true;
    if (dragged.kind !== "folder" || place === UNFILED) return false;

    const moving = folders.find((folder) => folder.uuid === dragged.uuid);
    if (moving === undefined) return false;
    return into === null || parentOptions(folders, moving).some((option) => option.folder.uuid === into);
}

/**
 * The tree as a search shows it
 *
 * @param nodes a tree built from what was found
 * @param searching whether a search is on
 *
 * @returns while searching only the folders with a find in or below them, otherwise every folder
 */
export function searchedTree<N extends { children: Array<N>; allEntries: Array<unknown> }>(
    nodes: Array<N>,
    searching: boolean,
): Array<N> {
    if (!searching) return nodes;
    return nodes
        .filter((node) => node.allEntries.length > 0)
        .map((node) => ({ ...node, children: searchedTree(node.children, searching) }));
}

/** One section of the search results: a folder and what was found in it */
export type FolderSection<N, T> = {
    /** The folder, `null` for what lies in no folder at all */
    node: N | null;
    /** What was found directly in it */
    entries: Array<T>;
};

/**
 * What was found anywhere in a tree, sorted onto its folders.
 *
 * The account's own folders come first, then what lies in no folder, and the
 * archive closes the list. Folders without a find of their own are left out.
 *
 * @param folders the folders of one kind
 * @param entries what was found
 * @param folderOf names the folder of one
 *
 * @returns one section per folder, and one for what lies in none
 */
export function byFolder<F extends FiledFolder, T>(
    folders: Array<F>,
    entries: Array<T>,
    folderOf: FolderOf<T>,
): Array<FolderSection<TreeNode<F, T>, T>> {
    const filed = flattenTree(buildTree(folders, entries, folderOf)).map((node) => ({ node, entries: node.entries }));
    const loose = entries.filter((entry) => folderOf(entry) === null);

    return [
        ...filed.filter((section) => section.node.folder.kind !== "Archive"),
        { node: null, entries: loose },
        ...filed.filter((section) => section.node.folder.kind === "Archive"),
    ].filter((section) => section.entries.length > 0);
}
