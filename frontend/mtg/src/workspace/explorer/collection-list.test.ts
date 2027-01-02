import { describe, expect, it } from "vitest";
import type { CollectionFolderResponse, CollectionOverviewResponse } from "src/api/generated";
import { collectionList } from "src/workspace/explorer/collection-list";
import type { CollectionNode } from "src/workspace/explorer/collection-list";
import { deckList } from "src/workspace/explorer/deck-list";
import { nothingFound, searchFor } from "src/workspace/explorer/search";
import type { KnownDeck } from "src/workspace/known-decks";

const collection = (name: string, folder: string | null = null, deck: string | null = null) =>
    ({ collection: { uuid: name, name, folder, deck }, cards: 1 }) as CollectionOverviewResponse;
const folder = (uuid: string, parent: string | null = null) =>
    ({ uuid, name: uuid, parent }) as CollectionFolderResponse;
const deck = (name: string) =>
    ({ uuid: name, name, role: "Owner", owner: null, overview: { deck: { uuid: name, name } } }) as KnownDeck;

const COLLECTIONS = [
    collection("Bulk box"),
    collection("Foils", "top row"),
    collection("Goblin stash"),
    collection("Lost", "gone"),
    collection("Trades", "shelf"),
    collection("Atraxa", "shelf", "d1"),
];
const FOLDERS = [folder("empty"), folder("shelf"), folder("top row", "shelf")];
const DECKS = [deck("Goblins"), deck("Burn")];

/**
 * What a search leaves of the collections
 *
 * @param query what is searched for
 *
 * @returns the folders and collections by name, folders with what lies in them and how many that are
 */
function listed(query: string) {
    const list = collectionList(COLLECTIONS, FOLDERS, searchFor(query));
    const names = (collections: Array<CollectionOverviewResponse>) =>
        collections.map(({ collection: { name } }) => name);
    const nested = (nodes: Array<CollectionNode>): Array<unknown> =>
        nodes.map(({ folder: { uuid }, allEntries, children, entries }) => [
            `${uuid}: ${allEntries.length}`,
            ...nested(children),
            ...names(entries),
        ]);
    return { folders: nested(list.folders), loose: names(list.loose), hits: list.hits };
}

describe("the collections in the Explorer", () => {
    it("lie in their folders, which count them all, without the cards of a Physical deck", () => {
        expect(listed("")).toEqual({
            folders: [["empty: 0"], ["shelf: 2", ["top row: 1", "Foils"], "Trades"]],
            loose: ["Bulk box", "Goblin stash", "Lost"],
            hits: 5,
        });
    });

    it("leave a search the folders with a match in or below them", () => {
        expect(listed(" FOIL ")).toEqual({ folders: [["shelf: 1", ["top row: 1", "Foils"]]], loose: [], hits: 1 });
        expect(listed("bulk")).toEqual({ folders: [], loose: ["Bulk box"], hits: 1 });
        expect(listed("atraxa")).toEqual({ folders: [], loose: [], hits: 0 });
    });

    it("are found by the search that finds the decks", () => {
        const found = (query: string) => {
            const search = searchFor(query);
            const { loose: collections } = listed(query);
            const { loose } = deckList(DECKS, [], search);
            const hits = { decks: loose.length, collections: collections.length };
            return {
                decks: loose.map(({ name }) => name),
                collections,
                nothing: nothingFound(search, Object.keys(hits), hits),
            };
        };
        expect(found(" GOB ")).toEqual({ decks: ["Goblins"], collections: ["Goblin stash"], nothing: false });
        expect(found("bulk")).toEqual({ decks: [], collections: ["Bulk box"], nothing: false });
        expect(found("burn")).toEqual({ decks: ["Burn"], collections: [], nothing: false });
        expect(found("zzz")).toEqual({ decks: [], collections: [], nothing: true });
    });
});
