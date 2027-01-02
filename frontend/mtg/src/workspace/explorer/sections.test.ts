import { describe, expect, it } from "vitest";
import { addTab, emptyArrangement } from "src/workspace/arrangement";
import { blockById, BLOCKS } from "src/workspace/blocks";
import { sectionAt, SECTIONS } from "src/workspace/explorer/sections";
import { resolveHref } from "src/workspace/places";
import { parseWorkspace } from "src/workspace/saved-workspace";

const tab = (block: string) => ({ id: block, block, subject: null, params: {}, tail: "", preview: false });

describe("the sections of the Explorer", () => {
    it("have ids and ranks of their own", () => {
        expect(new Set(SECTIONS.map((section) => section.id)).size).toBe(SECTIONS.length);
        expect(new Set(SECTIONS.map((section) => section.order)).size).toBe(SECTIONS.length);
    });

    it("are opened by the path of their list", () => {
        const sectionOf = (href: string) => {
            const place = resolveHref(BLOCKS, href);
            return place?.block === "explorer" ? sectionAt(place.path ?? "")?.id : undefined;
        };
        expect(sectionOf("/decks")).toBe("decks");
        expect(sectionOf("/decks?folder=x")).toBe("decks");
        expect(sectionOf("/decks/d1/cards")).toBeUndefined();
        expect(sectionOf("/collections")).toBe("collections");
        expect(sectionOf("/collections/c1/cards")).toBeUndefined();
        for (const { id, path } of SECTIONS) expect(sectionOf(path)).toBe(id);
    });

    it("take the place of Tabs that are gone", () => {
        for (const block of SECTIONS.flatMap((section) => section.replaces)) expect(blockById(block)).toBeUndefined();
    });

    it("leave one Explorer where a stored arrangement has the first of these Tabs", () => {
        const replaced = SECTIONS.flatMap((section) => section.replaces);
        const read = (...stored: Array<string>) => {
            const before = stored.reduce(
                (arrangement, block) => addTab(arrangement, tab(block), { side: "left" }),
                emptyArrangement(),
            );
            const actives = { deck: null, collection: null, last: null };
            const raw = JSON.stringify({ version: 1, arrangement: before, actives, subjects: {}, views: {} });
            const { tabs, edges } = parseWorkspace(raw, BLOCKS)!.arrangement;
            expect(tabs[edges.left.selected!].block).toBe("explorer");
            return edges.left.tabs.map((id) => tabs[id].block);
        };
        expect(replaced).toContain("deck-tree");
        expect(read("card-search", ...replaced)).toEqual(["card-search", "explorer"]);
        expect(read("card-search", "collections")).toEqual(["card-search", "explorer"]);
        expect(read("collections", "card-search", "deck-tree")).toEqual(["explorer", "card-search"]);
        expect(read("explorer", "card-search", "collections")).toEqual(["explorer", "card-search"]);
    });
});
