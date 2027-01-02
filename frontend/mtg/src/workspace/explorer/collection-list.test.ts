import { describe, expect, it } from "vitest";
import type { CollectionOverviewResponse } from "src/api/generated";
import { collectionList } from "src/workspace/explorer/collection-list";
import { deckList } from "src/workspace/explorer/deck-list";
import { nothingFound, searchFor } from "src/workspace/explorer/search";
import type { KnownDeck } from "src/workspace/known-decks";

const collection = (name: string, deck: string | null = null) =>
    ({ collection: { uuid: name, name, deck }, cards: 1 }) as CollectionOverviewResponse;
const deck = (name: string) =>
    ({ uuid: name, name, role: "Owner", owner: null, overview: { deck: { uuid: name, name } } }) as KnownDeck;

const COLLECTIONS = [collection("Bulk box"), collection("Goblin stash"), collection("Atraxa", "d1")];
const DECKS = [deck("Goblins"), deck("Burn")];

/**
 * What a search leaves of the collections
 *
 * @param query what is searched for
 *
 * @returns their names
 */
const listed = (query: string) => collectionList(COLLECTIONS, searchFor(query)).map(({ collection: { name } }) => name);

describe("the collections in the Explorer", () => {
    it("are those on the shelf, without the cards of a Physical deck", () => {
        expect(listed("")).toEqual(["Bulk box", "Goblin stash"]);
        expect(listed("atraxa")).toEqual([]);
    });

    it("are found by the search that finds the decks", () => {
        const found = (query: string) => {
            const search = searchFor(query);
            const collections = listed(query);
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
