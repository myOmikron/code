import { describe, expect, it } from "vitest";
import { entryZones } from "src/workspace/deck/entry-zones";
import type { DeckZone } from "src/api/generated";

const ZONES: Array<DeckZone> = ["Commander", "Main", "Maybe"];
const BEAR = { typeLine: "Creature — Bear", oracleText: "" };
const KRENKO = { typeLine: "Legendary Creature — Goblin Warrior", oracleText: "" };

describe("the zones a Deck entry can lie in", () => {
    it("include the commanders only for a card that can lead", () => {
        expect(entryZones(ZONES, "Main", KRENKO)).toEqual(ZONES);
        expect(entryZones(ZONES, "Main", BEAR)).toEqual(["Main", "Maybe"]);
    });

    it("leave the commanders out while the card is not known", () => {
        expect(entryZones(ZONES, "Main", null)).toEqual(["Main", "Maybe"]);
    });

    it("always include the zone it lies in", () => {
        expect(entryZones(ZONES, "Commander", BEAR)).toEqual(ZONES);
    });
});
