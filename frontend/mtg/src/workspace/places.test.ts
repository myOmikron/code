import { describe, expect, it } from "vitest";
import type { BlockAddress } from "src/workspace/places";
import { hrefOf, resolveHref } from "src/workspace/places";

const BLOCKS: Array<BlockAddress> = [
    { id: "home", paths: ["/home"] },
    { id: "deck-tree", paths: ["/decks"] },
    { id: "watch-list", paths: ["/watch-lists/$watchListUuid"] },
    {
        id: "deck-cards",
        subject: { kinds: ["deck"], areas: ["own", "collaborating"], binding: "bound", view: "cards", index: true },
    },
    {
        id: "deck-history",
        subject: { kinds: ["deck"], areas: ["own"], binding: "following", view: "history" },
    },
    { id: "card-details", subject: { kinds: ["deck", "collection"], areas: ["own"], binding: "following" } },
    { id: "collections" },
];

const LISTS: Array<BlockAddress> = [{ id: "explorer", paths: ["/decks", "/collections"] }];

const ATRAXA = { kind: "deck", area: "own", id: "atraxa" } as const;

describe("resolveHref", () => {
    it("finds the building block of a plain path and keeps its search", () => {
        expect(resolveHref(BLOCKS, "/decks?folder=f1")).toEqual({
            block: "deck-tree",
            subject: null,
            params: {},
            tail: "?folder=f1",
        });
    });

    it("reads the parameters of a path", () => {
        expect(resolveHref(BLOCKS, "/watch-lists/a%20b")?.params).toEqual({ watchListUuid: "a b" });
    });

    it("names the deck and the area it is read in", () => {
        expect(resolveHref(BLOCKS, "/collaborating/atraxa/cards?q=x")).toEqual({
            block: "deck-cards",
            subject: { kind: "deck", area: "collaborating", id: "atraxa" },
            params: {},
            tail: "?q=x",
        });
    });

    it("opens the index of a deck as its cards", () => {
        expect(resolveHref(BLOCKS, "/decks/atraxa")?.block).toBe("deck-cards");
        expect(resolveHref(BLOCKS, "/decks/atraxa/")?.block).toBe("deck-cards");
    });

    it("keeps what lies below a view", () => {
        expect(resolveHref(BLOCKS, "/decks/atraxa/history/c1?x=1")).toMatchObject({
            block: "deck-history",
            tail: "/c1?x=1",
        });
    });

    it("answers nothing for areas the Workspace does not have", () => {
        for (const href of ["/scan", "/collections", "/decks/atraxa/advisor", "/global/decks/atraxa/cards", "/"]) {
            expect(resolveHref(BLOCKS, href)).toBeNull();
        }
    });

    it("does not take a similar path for a view", () => {
        expect(resolveHref(BLOCKS, "/decks/atraxa/cardsharp")).toBeNull();
    });
});

describe("a building block with several paths", () => {
    it("answers to each of them and says which one it was", () => {
        expect(resolveHref(LISTS, "/decks?folder=f1")).toMatchObject({
            block: "explorer",
            path: "/decks",
            tail: "?folder=f1",
        });
        expect(resolveHref(LISTS, "/collections/")).toMatchObject({ block: "explorer", path: "/collections" });
        expect(resolveHref(LISTS, "/watch-lists")).toBeNull();
    });

    it("keeps the path it was opened by, and has the first one otherwise", () => {
        const at = (path?: string) => hrefOf(LISTS[0], { params: {}, tail: "", path }, null);
        expect(at("/collections")).toBe("/collections");
        expect(at()).toBe("/decks");
        expect(at("/gone")).toBe("/decks");
    });
});

describe("hrefOf", () => {
    it("writes today's paths", () => {
        const at = (block: string) => BLOCKS.find((entry) => entry.id === block)!;
        expect(hrefOf(at("home"), { params: {}, tail: "" }, null)).toBe("/home");
        expect(hrefOf(at("watch-list"), { params: { watchListUuid: "a b" }, tail: "" }, null)).toBe(
            "/watch-lists/a%20b",
        );
        expect(hrefOf(at("deck-cards"), { params: {}, tail: "?q=x" }, ATRAXA)).toBe("/decks/atraxa/cards?q=x");
    });

    it("has none for a block without a URL, without a deck or in another area", () => {
        const at = (block: string) => BLOCKS.find((entry) => entry.id === block)!;
        expect(hrefOf(at("collections"), { params: {}, tail: "" }, null)).toBeNull();
        expect(hrefOf(at("card-details"), { params: {}, tail: "" }, ATRAXA)).toBeNull();
        expect(hrefOf(at("deck-history"), { params: {}, tail: "" }, null)).toBeNull();
        expect(
            hrefOf(at("deck-history"), { params: {}, tail: "" }, { kind: "deck", area: "public", id: "x" }),
        ).toBeNull();
    });
});
