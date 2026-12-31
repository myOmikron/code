import { describe, expect, it } from "vitest";
import { BLOCKS } from "src/workspace/blocks";
import { firstArrangement } from "src/workspace/saved-workspace";
import { resolveHref } from "src/workspace/places";

describe("the building blocks", () => {
    it("have ids of their own", () => {
        expect(new Set(BLOCKS.map((block) => block.id)).size).toBe(BLOCKS.length);
    });

    it("map today's paths to their Tabs", () => {
        const blockAt = (href: string) => resolveHref(BLOCKS, href)?.block;
        expect(blockAt("/home")).toBe("home");
        expect(blockAt("/decks?folder=x")).toBe("deck-tree");
        expect(blockAt("/decks/d1/cards")).toBe("deck-cards");
        expect(blockAt("/collaborating/d1")).toBe("deck-cards");
        expect(blockAt("/whats-new")).toBe("whats-new");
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
});
