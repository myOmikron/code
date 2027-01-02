import { describe, expect, it } from "vitest";
import type { DeckFolderResponse, DeckOverviewResponse } from "src/api/generated";
import { deckList } from "src/workspace/explorer/deck-list";
import type { DeckNode } from "src/workspace/explorer/deck-list";
import { nothingFound, searchFor } from "src/workspace/explorer/search";
import type { KnownDeck } from "src/workspace/known-decks";

const deck = (name: string, folder: string | null = null, owner: string | null = null): KnownDeck => ({
    uuid: name,
    name,
    role: owner === null ? "Owner" : "Viewer",
    owner,
    overview: { deck: { uuid: name, name, folder } } as DeckOverviewResponse,
});
const folder = (uuid: string, parent: string | null = null, kind = "Custom") =>
    ({ uuid, name: uuid, parent, kind }) as DeckFolderResponse;

const FOLDERS = [folder("edh"), folder("elves", "edh"), folder("empty"), folder("old", null, "Archive")];
const DECKS = [
    deck("Lathril", "elves"),
    deck("Atraxa", "edh"),
    deck("Burn"),
    deck("Lost", "gone"),
    deck("Goblins", "old"),
    deck("Elfball", null, "anna"),
];

/**
 * What a search leaves of the decks
 *
 * @param query what is searched for
 *
 * @returns the folders and decks by name, folders with what lies in them
 */
function listed(query: string) {
    const list = deckList(DECKS, FOLDERS, searchFor(query));
    const names = (decks: Array<KnownDeck>) => decks.map(({ name }) => name);
    const nested = (nodes: Array<DeckNode>): Array<unknown> =>
        nodes.map((node) => [node.folder.uuid, ...nested(node.children), ...names(node.entries)]);
    return {
        folders: nested(list.folders),
        loose: names(list.loose),
        shared: names(list.shared),
        archive: nested(list.archive),
        hits: list.hits,
    };
}

describe("the decks in the Explorer", () => {
    it("lie in their folders, those of others apart and the Archive at the end", () => {
        expect(listed("")).toEqual({
            folders: [["edh", ["elves", "Lathril"], "Atraxa"], ["empty"]],
            loose: ["Burn", "Lost"],
            shared: ["Elfball"],
            archive: [["old", "Goblins"]],
            hits: 6,
        });
    });

    it("leave a search the folders with a match in or below them", () => {
        expect(listed(" LATH ")).toEqual({
            folders: [["edh", ["elves", "Lathril"]]],
            loose: [],
            shared: [],
            archive: [],
            hits: 1,
        });
        expect(listed("elf")).toMatchObject({ folders: [], shared: ["Elfball"], hits: 1 });
        expect(listed("gob")).toMatchObject({ archive: [["old", "Goblins"]], hits: 1 });
        expect(listed("zzz").hits).toBe(0);
    });
});

describe("a search over every section", () => {
    const search = searchFor("x");

    it("finds nothing once no section has a match", () => {
        expect(nothingFound(search, ["decks", "boxes"], { decks: 0, boxes: 0 })).toBe(true);
        expect(nothingFound(search, ["decks", "boxes"], { decks: 0, boxes: 1 })).toBe(false);
    });

    it("does not say so for a section that is still read or could not be", () => {
        expect(nothingFound(search, ["decks", "boxes"], { decks: 0, boxes: null })).toBe(false);
        expect(nothingFound(search, ["decks", "boxes"], { decks: 0 })).toBe(false);
    });

    it("does not say so without a search", () => {
        expect(nothingFound(searchFor("  "), ["decks"], { decks: 0 })).toBe(false);
    });
});
