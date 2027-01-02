import type { DeckFolderResponse } from "src/api/generated";
import { buildTree, searchedTree } from "src/utils/folders";
import type { TreeNode } from "src/utils/folders";
import type { ExplorerSearch } from "src/workspace/explorer/search";
import type { KnownDeck } from "src/workspace/known-decks";

/** A Deck folder with what lies in it */
export type DeckNode = TreeNode<DeckFolderResponse, KnownDeck>;

/** What the deck section of the Explorer lists, from top to bottom */
export type DeckList = {
    /** The reader's folders */
    folders: Array<DeckNode>;
    /** Their decks in no folder */
    loose: Array<KnownDeck>;
    /** What others share with them */
    shared: Array<KnownDeck>;
    /** The Archive, none before something was archived */
    archive: Array<DeckNode>;
    /** How many decks there are in all of it */
    hits: number;
};

/**
 * Sorts the decks a search leaves onto where the Explorer shows them
 *
 * @param decks every deck the reader has a role on
 * @param folders their folders
 * @param search the search
 *
 * @returns the decks and the folders; while searching only folders with a match in or below them
 */
export function deckList(
    decks: Array<KnownDeck>,
    folders: Array<DeckFolderResponse>,
    search: ExplorerSearch,
): DeckList {
    const found = decks.filter(({ name }) => search.finds(name));
    const own = found.filter(({ owner }) => owner === null);
    const known = new Set(folders.map(({ uuid }) => uuid));
    const folderOf = ({ overview }: KnownDeck) => {
        const folder = overview.deck.folder ?? null;
        return folder !== null && known.has(folder) ? folder : null;
    };
    const tree = searchedTree(buildTree(folders, own, folderOf), search.active);
    return {
        folders: tree.filter(({ folder }) => folder.kind !== "Archive"),
        loose: own.filter((deck) => folderOf(deck) === null),
        shared: found.filter(({ owner }) => owner !== null),
        archive: tree.filter(({ folder }) => folder.kind === "Archive"),
        hits: found.length,
    };
}
