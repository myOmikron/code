import { describe, expect, it } from "vitest";
import type { DeckRole, MeResponse } from "src/api/generated";
import { blockById, BLOCKS } from "src/workspace/blocks";
import { isOffered } from "src/workspace/building-block";
import { firstArrangement } from "src/workspace/saved-workspace";
import { resolveHref } from "src/workspace/places";
import type { SubjectRef } from "src/workspace/subjects";

describe("the building blocks", () => {
    it("have ids of their own", () => {
        expect(new Set(BLOCKS.map((block) => block.id)).size).toBe(BLOCKS.length);
    });

    it("have a rank of their own, those of the advisor next to each other", () => {
        expect(new Set(BLOCKS.map((block) => block.order)).size).toBe(BLOCKS.length);
        const ids = BLOCKS.map((block) => block.id);
        const first = ids.indexOf("deck-cockpit");
        expect(ids.slice(first, first + 3)).toEqual(["deck-cockpit", "deck-suggestions", "deck-combos"]);
    });

    it("map today's paths to their Tabs", () => {
        const blockAt = (href: string) => resolveHref(BLOCKS, href)?.block;
        expect(blockAt("/home")).toBe("home");
        expect(blockAt("/decks?folder=x")).toBe("deck-tree");
        expect(blockAt("/decks/d1/cards")).toBe("deck-cards");
        expect(blockAt("/collaborating/d1")).toBe("deck-cards");
        expect(blockAt("/whats-new")).toBe("whats-new");
        expect(blockAt("/decks/d1/advisor")).toBe("deck-suggestions");
        expect(blockAt("/decks/d1/advisor?swipe=true")).toBe("deck-suggestions");
        expect(blockAt("/decks/d1/advisor/cockpit")).toBe("deck-cockpit");
        expect(blockAt("/decks/d1/advisor/combos")).toBe("deck-combos");
    });

    it("offer the advisor to those who may edit the active deck, in Tabs that follow it", () => {
        const advisor = ["deck-cockpit", "deck-suggestions", "deck-combos"].map((id) => blockById(id)!);
        const offeredTo = (role: DeckRole) =>
            advisor.filter((block) =>
                isOffered(block, {
                    account: {} as MeResponse,
                    subject: { kind: "deck", area: role === "Viewer" ? "collaborating" : "own", id: "d1" },
                    role,
                }),
            ).length;
        expect(offeredTo("Owner")).toBe(3);
        expect(offeredTo("Editor")).toBe(3);
        expect(offeredTo("Viewer")).toBe(0);
        expect(advisor.map((block) => block.subject?.binding)).toEqual(["following", "following", "following"]);
    });

    it("read a deck's views out of its paths, with what follows them", () => {
        const at = (href: string) => {
            const place = resolveHref(BLOCKS, href);
            return place && [place.block, place.subject?.area, place.tail];
        };
        expect(at("/decks/d1/statistics")).toEqual(["deck-statistics", "own", ""]);
        expect(at("/collaborating/d1/statistics")).toEqual(["deck-statistics", "collaborating", ""]);
        expect(at("/decks/d1/goldfish")).toEqual(["deck-goldfish", "own", ""]);
        expect(at("/decks/d1/history")).toEqual(["deck-history", "own", ""]);
        expect(at("/decks/d1/history/c7")).toEqual(["deck-history", "own", "/c7"]);
        expect(at("/decks/d1/physical-deck")).toEqual(["deck-physical", "own", ""]);
    });

    it("read a collection's views out of its paths, with what follows them", () => {
        const at = (href: string) => {
            const place = resolveHref(BLOCKS, href);
            return place && [place.block, place.subject?.kind, place.subject?.id, place.tail];
        };
        expect(resolveHref(BLOCKS, "/collections")?.block).toBe("collections");
        expect(at("/collections/c1")).toEqual(["collection-cards", "collection", "c1", ""]);
        expect(at("/collections/c1/cards?page=2&card=e1")).toEqual([
            "collection-cards",
            "collection",
            "c1",
            "?page=2&card=e1",
        ]);
        expect(at("/collections/c1/statistics")).toEqual(["collection-statistics", "collection", "c1", ""]);
        expect(at("/collections/c1/on-loan")).toEqual(["collection-on-loan", "collection", "c1", ""]);
    });

    it("bind the cards of a collection, while its statistics and loans follow the active one", () => {
        const blocks = ["collection-cards", "collection-statistics", "collection-on-loan"].map((id) => blockById(id)!);
        expect(blocks.map((block) => block.subject?.binding)).toEqual(["bound", "following", "following"]);
        const account = {} as MeResponse;
        const offered = (subject: SubjectRef | null) =>
            blocks.filter((block) => isOffered(block, { account, subject, role: null })).map((block) => block.id);
        expect(offered({ kind: "collection", area: "own", id: "c1" })).toHaveLength(3);
        expect(offered(null)).toEqual(["collection-statistics", "collection-on-loan"]);
    });

    it("leave the areas that cover the Workspace to the Classic layout", () => {
        for (const href of ["/scan/live", "/game-utils/life-tracker", "/auth/login", "/profile/settings"]) {
            expect(resolveHref(BLOCKS, href)).toBeNull();
        }
    });

    it("start with the deck tree, home and the card details on show", () => {
        const { edges, tabs, focused } = firstArrangement(BLOCKS);
        expect(tabs[edges.left.selected!].block).toBe("deck-tree");
        expect(tabs[edges.right.selected!].block).toBe("card-details");
        expect(tabs[focused!].block).toBe("home");
        expect(edges.bottom.selected).toBeNull();
    });

    it("offer adding cards where the reader may, and the tags to every reader", () => {
        const account = {} as MeResponse;
        const deck: SubjectRef = { kind: "deck", area: "collaborating", id: "d1" };
        const collection: SubjectRef = { kind: "collection", area: "own", id: "c1" };
        const offers = (id: string, subject: SubjectRef | null, role: "Editor" | "Viewer" | null) =>
            isOffered(
                BLOCKS.find((block) => block.id === id)!,
                { account, subject, role },
            );
        expect(offers("add-cards", { ...deck, area: "own" }, "Editor")).toBe(true);
        expect(offers("add-cards", deck, "Viewer")).toBe(false);
        expect(offers("add-cards", collection, null)).toBe(true);
        expect(offers("add-cards", { ...collection, area: "public" }, null)).toBe(false);
        expect(offers("add-cards", null, null)).toBe(true);
        expect(offers("deck-tags", deck, "Viewer")).toBe(true);
    });

    it("let the Tabs about a deck follow the Active deck", () => {
        for (const id of ["add-cards", "card-details", "deck-tags", "card-search"]) {
            expect(BLOCKS.find((block) => block.id === id)?.subject?.binding).toBe("following");
        }
    });
});
