import { describe, expect, it } from "vitest";
import type { WatchListOverviewResponse } from "src/api/generated";
import { addTab, emptyArrangement } from "src/workspace/arrangement";
import { BLOCKS, navigationBlocks } from "src/workspace/blocks";
import { nothingFound, searchFor } from "src/workspace/explorer/search";
import { sectionAt, SECTIONS } from "src/workspace/explorer/sections";
import { foundWatchLists } from "src/workspace/explorer/watch-lists";
import { resolveHref } from "src/workspace/places";
import { parseWorkspace } from "src/workspace/saved-workspace";

const tab = (block: string) => ({ id: block, block, subject: null, params: {}, tail: "", preview: false });

/**
 * A stored left edge, read again
 *
 * @param blocks the blocks of its Tabs, in this order
 *
 * @returns the blocks of its Tabs now
 */
function readEdge(...blocks: Array<string>) {
    const arrangement = blocks.reduce(
        (before, block) => addTab(before, tab(block), { side: "left" }),
        emptyArrangement(),
    );
    const actives = { deck: null, collection: null, last: null };
    const raw = JSON.stringify({ version: 1, arrangement, actives, subjects: {}, views: {} });
    const { tabs, edges } = parseWorkspace(raw, BLOCKS)!.arrangement;
    return edges.left.tabs.map((id) => tabs[id].block);
}

describe("the watch lists in the Explorer", () => {
    it("are the last section, which the path of their list opens", () => {
        expect(SECTIONS.at(-1)?.id).toBe("watch-lists");
        expect(resolveHref(BLOCKS, "/watch-lists")).toMatchObject({ block: "explorer", path: "/watch-lists" });
        expect(sectionAt("/watch-lists")?.id).toBe("watch-lists");
    });

    it("leave a single watch list to the Classic layout", () => {
        expect(resolveHref(BLOCKS, "/watch-lists/a1")).toBeNull();
    });

    it("have no entry of their own in the navigation, unlike Tournaments", () => {
        const navigation = navigationBlocks().map(({ id }) => id);
        expect(navigation).not.toContain("watch-lists");
        expect(navigation).toContain("tournaments");
    });

    it("turn a stored Tab into the Explorer, alone or beside other replaced ones", () => {
        expect(readEdge("card-search", "watch-lists", "tournaments")).toEqual([
            "card-search",
            "explorer",
            "tournaments",
        ]);
        expect(readEdge("watch-lists", "card-search", "deck-tree")).toEqual(["explorer", "card-search"]);
        expect(readEdge("deck-tree", "card-search", "watch-lists")).toEqual(["explorer", "card-search"]);
    });
});

describe("a search over the watch lists", () => {
    const lists = ["Wants for Atraxa", "Goblin upgrades"].map(
        (name) => ({ list: { uuid: name, name }, entries: 3, unread: 1 }) as WatchListOverviewResponse,
    );
    const found = (query: string) => foundWatchLists(lists, searchFor(query)).map(({ list }) => list.name);

    it("leaves those with the words in their name, and all without one", () => {
        expect(found("")).toEqual(["Wants for Atraxa", "Goblin upgrades"]);
        expect(found(" GOBLIN ")).toEqual(["Goblin upgrades"]);
        expect(found("zzz")).toEqual([]);
    });

    it("counts as a match where no other section has one", () => {
        const all = SECTIONS.map(({ id }) => id);
        const none = Object.fromEntries(all.map((id) => [id, 0]));
        const search = searchFor("goblin");
        expect(nothingFound(search, all, { ...none, "watch-lists": found("goblin").length })).toBe(false);
        expect(nothingFound(search, all, none)).toBe(true);
    });
});
