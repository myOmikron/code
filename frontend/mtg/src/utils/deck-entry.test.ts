import { describe, expect, it } from "vitest";
import type { DeckCardResponse, DeckZone } from "src/api/generated";
import { copiesOf, zoneEntryOf } from "src/utils/deck-entry";
import type { Printing } from "src/utils/scryfall";

/**
 * A Deck entry, with only what the lookup reads
 *
 * @param uuid tells the entry apart
 * @param zone where it lies
 * @param printing which printing it holds
 * @param name the card's name
 * @param kind whether it holds foil copies, plain when left out
 * @param kind.foil whether its copies are foil
 *
 * @returns the entry
 */
function entry(
    uuid: string,
    zone: DeckZone,
    printing: string,
    name: string,
    { foil = false }: { foil?: boolean } = {},
) {
    return { uuid, zone, printing, quantity: 1, foil, card: { name } } as unknown as DeckCardResponse;
}

/**
 * A search hit, with only what the lookup reads
 *
 * @param id the printing's id
 * @param name the card's name
 *
 * @returns the hit
 */
function hit(id: string, name: string) {
    return { id, name } as unknown as Printing;
}

describe("zoneEntryOf", () => {
    it("finds the entry holding the same card in another printing", () => {
        const entries = [entry("bolt-m10", "Main", "m10", "Lightning Bolt")];

        expect(zoneEntryOf(entries, "Main", hit("2xm", "Lightning Bolt"))?.uuid).toBe("bolt-m10");
    });

    it("takes the entry of the identical printing over another printing of the card", () => {
        const entries = [
            entry("bolt-m10", "Main", "m10", "Lightning Bolt"),
            entry("bolt-2xm", "Main", "2xm", "Lightning Bolt"),
        ];

        expect(zoneEntryOf(entries, "Main", hit("2xm", "Lightning Bolt"))?.uuid).toBe("bolt-2xm");
    });

    it("takes a plain entry of the card over a foil one", () => {
        const entries = [
            entry("bolt-foil", "Main", "m10", "Lightning Bolt", { foil: true }),
            entry("bolt-plain", "Main", "m12", "Lightning Bolt"),
        ];

        expect(zoneEntryOf(entries, "Main", hit("2xm", "Lightning Bolt"))?.uuid).toBe("bolt-plain");
    });

    it("takes a foil entry of the card when the zone holds no plain one", () => {
        const entries = [entry("bolt-foil", "Main", "m10", "Lightning Bolt", { foil: true })];

        expect(zoneEntryOf(entries, "Main", hit("2xm", "Lightning Bolt"))?.uuid).toBe("bolt-foil");
    });

    it("takes the identical printing first, even in foil", () => {
        const entries = [
            entry("bolt-plain", "Main", "m10", "Lightning Bolt"),
            entry("bolt-2xm-foil", "Main", "2xm", "Lightning Bolt", { foil: true }),
        ];

        expect(zoneEntryOf(entries, "Main", hit("2xm", "Lightning Bolt"))?.uuid).toBe("bolt-2xm-foil");
    });

    it("ignores the card in other zones", () => {
        const entries = [entry("bolt-side", "Side", "m10", "Lightning Bolt")];

        expect(zoneEntryOf(entries, "Main", hit("2xm", "Lightning Bolt"))).toBeUndefined();
    });
});

describe("copiesOf", () => {
    const entries = [
        entry("a", "Main", "m10", "Lightning Bolt"),
        entry("b", "Main", "lea", "Lightning Bolt", { foil: true }),
        entry("c", "Maybe", "m10", "Lightning Bolt"),
        entry("d", "Main", "c21", "Sol Ring"),
    ];

    it("counts a card in one zone over all its printings", () => {
        expect(copiesOf(entries, "Main", { name: "Lightning Bolt" })).toBe(2);
    });

    it("counts it in the whole deck", () => {
        expect(copiesOf(entries, null, { name: "Lightning Bolt" })).toBe(3);
    });
});
