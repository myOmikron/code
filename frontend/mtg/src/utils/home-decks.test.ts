import { describe, expect, it, vi } from "vitest";
import type { DeckOverviewResponse, FormatRulesResponse } from "src/api/generated";

vi.mock("src/api/api", () => ({ Api: {} }));

const { homeDecks } = await import("src/utils/home-decks");

const formats = [{ slug: "commander", deck_size: { cards: 100 } }] as Array<FormatRulesResponse>;
const deck = (uuid: string, cards: number, day: number) =>
    ({ cards, deck: { uuid, format: "commander", created_at: `2026-01-0${day}` } }) as DeckOverviewResponse;
const ids = (decks: Array<DeckOverviewResponse>) => decks.map((overview) => overview.deck.uuid);

describe("homeDecks", () => {
    it("leads with the unfinished deck that is furthest along", () => {
        const { lead, rest } = homeDecks([deck("new", 10, 3), deck("almost", 90, 1), deck("done", 100, 2)], formats);
        expect(lead?.deck.uuid).toBe("almost");
        expect(ids(rest)).toEqual(["new", "done"]);
    });

    it("leads with the newest once all are finished", () => {
        expect(homeDecks([deck("old", 100, 1), deck("new", 100, 2)], formats).lead?.deck.uuid).toBe("new");
        expect(homeDecks([], formats)).toEqual({ lead: null, rest: [] });
    });
});
