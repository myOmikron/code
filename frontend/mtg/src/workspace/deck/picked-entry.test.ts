import { describe, expect, it } from "vitest";
import type { DeckCardResponse } from "src/api/generated";
import { pickedEntry } from "src/workspace/deck/picked-entry";

const entry = (uuid: string, printing: string, name: string) =>
    ({ uuid, printing, card: { name } }) as unknown as DeckCardResponse;

const bolt = entry("a", "bolt-m10", "Lightning Bolt");
const ring = entry("b", "ring-c21", "Sol Ring");

describe("the Deck entry behind a picked card", () => {
    it("is the one that was picked, whatever its printing is by now", () => {
        const picked = { printing: "bolt-lea", name: "Lightning Bolt", entry: "a" };
        expect(pickedEntry([ring, bolt], picked)).toBe(bolt);
    });

    it("is the one with the same printing once the server gave it another id", () => {
        const picked = { printing: "bolt-m10", name: "Lightning Bolt", entry: "new:1" };
        expect(pickedEntry([ring, bolt], picked)).toBe(bolt);
    });

    it("is the one of the same name once another printing took the picked one in", () => {
        const picked = { printing: "bolt-lea", name: "Lightning Bolt", entry: "gone" };
        expect(pickedEntry([ring, bolt], picked)).toBe(bolt);
    });

    it("is none for a card that left the deck, even where names are not known", () => {
        expect(pickedEntry([ring], { printing: "bolt-m10", name: "Lightning Bolt", entry: "a" })).toBeNull();
        const nameless = { uuid: "c", printing: "x", card: null } as unknown as DeckCardResponse;
        expect(pickedEntry([nameless], { printing: "y", name: null, entry: "a" })).toBeNull();
    });

    it("is none for a card picked in a search", () => {
        expect(pickedEntry([bolt], { printing: "bolt-m10", name: "Lightning Bolt", entry: null })).toBeNull();
    });
});
