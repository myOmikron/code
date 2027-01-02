import { describe, expect, it } from "vitest";
import type { DeckCardResponse, ListedEntryResponse } from "src/api/generated";
import type { Printing } from "src/utils/scryfall";
import type { HeldCard } from "src/workspace/card-drop";
import { opensFor } from "src/workspace/explorer/hold-open";
import type { FiledTree, Held } from "src/workspace/explorer/hold-open";

const DECKS: FiledTree = {
    holds: "deck",
    folders: [
        { uuid: "casual", name: "Casual", parent: "commander", kind: "Custom" },
        { uuid: "commander", name: "Commander", kind: "Custom" },
        { uuid: "modern", name: "Modern", kind: "Custom" },
        { uuid: "archive", name: "Archive", kind: "Archive" },
    ],
};
const COLLECTIONS: FiledTree = {
    holds: "collection",
    folders: [
        { uuid: "shelf", name: "Shelf" },
        { uuid: "top row", name: "Top row", parent: "shelf" },
        { uuid: "attic", name: "Attic" },
    ],
};

const deck: Held = { kind: "deck", uuid: "goblins", from: "casual" };
const deckFolder: Held = { kind: "folder", uuid: "commander", from: null };
const collection: Held = { kind: "collection", uuid: "bulk", from: null };
const collectionFolder: Held = { kind: "folder", uuid: "shelf", from: null };
const card = (held: HeldCard | null): Held => ({ kind: "card", card: held });

/**
 * What opens for something that is held over it
 *
 * @param held what is held
 *
 * @returns the folders by id and the sections by what they hold
 */
function opened(held: Held): Array<string> {
    return [DECKS, COLLECTIONS].flatMap((tree) => [
        ...(opensFor(tree, held, null) ? [`${tree.holds} section`] : []),
        ...tree.folders.map(({ uuid }) => uuid).filter((folder) => opensFor(tree, held, folder)),
    ]);
}

describe("what opens when something is held over it", () => {
    it("is the deck section and its folders for a deck", () => {
        expect(opened(deck)).toEqual(["deck section", "commander", "modern", "archive"]);
    });

    it("is the collection section and its folders for a collection", () => {
        expect(opened(collection)).toEqual(["collection section", "shelf", "top row", "attic"]);
    });

    it("is for a folder what it fits into: neither itself, nor one below it, nor the Archive", () => {
        expect(opened(deckFolder)).toEqual(["deck section", "modern"]);
        expect(opened(collectionFolder)).toEqual(["collection section", "attic"]);
    });

    it("is everything for a card that decks and collections take", () => {
        const everything = [
            "deck section",
            "casual",
            "commander",
            "modern",
            "archive",
            "collection section",
            "shelf",
            "top row",
            "attic",
        ];
        const stack = {} as ListedEntryResponse;
        expect(opened(card({ from: "search", printing: {} as Printing }))).toEqual(everything);
        expect(
            opened(card({ from: "collection", collection: "bulk", physicalDeck: false, entry: stack, tab: "t" })),
        ).toEqual(everything);
        expect(opened(card(null))).toEqual(everything);
    });

    it("is only what holds decks for a card that no collection takes", () => {
        const decks = ["deck section", "casual", "commander", "modern", "archive"];
        const entry = {} as DeckCardResponse;
        const stack = {} as ListedEntryResponse;
        expect(
            opened(card({ from: "deck", deck: { kind: "deck", area: "own", id: "goblins" }, entry, tab: "t" })),
        ).toEqual(decks);
        expect(
            opened(card({ from: "collection", collection: "bulk", physicalDeck: true, entry: stack, tab: "t" })),
        ).toEqual(decks);
    });
});
