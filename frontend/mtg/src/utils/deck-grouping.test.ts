import { describe, expect, it } from "vitest";
import type { DeckCardResponse, DeckTagResponse } from "src/api/generated";
import { groupDeck, zoneOfGroup } from "src/utils/deck-grouping";
import FIXTURE from "src/utils/card-group-keys.fixture.json";

const RAMP: DeckTagResponse = { uuid: "tag-ramp", name: "Ramp", color: "lime", icon: "ramp", deck: null };
const WINCON: DeckTagResponse = {
    uuid: "tag-wincon",
    name: "Wincon",
    color: "fuchsia",
    icon: "trophy",
    deck: "deck",
};

/**
 * A slot, with only what the grouping reads
 *
 * @param uuid the slot's id
 * @param zone which zone it sits in
 * @param tags the tags on it
 *
 * @returns the slot
 */
function slot(uuid: string, zone: DeckCardResponse["zone"], tags: Array<string>): DeckCardResponse {
    return {
        uuid,
        printing: `printing-${uuid}`,
        quantity: 1,
        zone,
        tags,
        card: null,
    } as unknown as DeckCardResponse;
}

describe("groupDeck by tag", () => {
    const cards = [
        slot("commander", "Commander", []),
        slot("sol-ring", "Main", [RAMP.uuid]),
        slot("thoracle", "Main", [RAMP.uuid, WINCON.uuid]),
        slot("island", "Main", []),
        slot("sideboard", "Side", [RAMP.uuid]),
        slot("maybe", "Maybe", []),
    ];

    it("keeps the zones outside the deck to themselves", () => {
        const groups = groupDeck(cards, "tag", "name", [RAMP, WINCON]);
        const keys = groups.map((group) => group.key);

        expect(keys).toStrictEqual(["zone:Commander", RAMP.uuid, WINCON.uuid, "untagged", "zone:Side", "zone:Maybe"]);
    });

    it("counts a tagged card outside the deck only in its zone", () => {
        const groups = groupDeck(cards, "tag", "name", [RAMP, WINCON]);
        const ramp = groups.find((group) => group.key === RAMP.uuid);

        expect(ramp?.cards.map((card) => card.uuid)).toStrictEqual(["sol-ring", "thoracle"]);
        expect(groups.find((group) => group.key === "zone:Side")?.cards).toHaveLength(1);
    });

    it("lists a card with several tags under each of them", () => {
        const groups = groupDeck(cards, "tag", "name", [RAMP, WINCON]);

        expect(groups.find((group) => group.key === WINCON.uuid)?.cards.map((card) => card.uuid)).toStrictEqual([
            "thoracle",
        ]);
    });

    it("puts what carries no tag under one heading", () => {
        const groups = groupDeck(cards, "tag", "name", [RAMP, WINCON]);

        expect(groups.find((group) => group.key === "untagged")?.cards.map((card) => card.uuid)).toStrictEqual([
            "island",
        ]);
    });
});

/**
 * A slot with the card data the mana grouping reads
 *
 * @param uuid the slot's id, doubling as the card's name
 * @param zone which zone it sits in
 * @param type its type line
 * @param manaValue what its printed cost adds up to
 *
 * @returns the slot
 */
function costed(uuid: string, zone: DeckCardResponse["zone"], type: string, manaValue: number): DeckCardResponse {
    return {
        uuid,
        printing: `printing-${uuid}`,
        quantity: 1,
        zone,
        tags: [],
        card: { name: uuid, type_line: type, mana_value: manaValue },
    } as unknown as DeckCardResponse;
}

describe("groupDeck by mana under an eminence", () => {
    const cards = [
        costed("The Ur-Dragon", "Commander", "Legendary Creature — Dragon Avatar", 9),
        costed("terror-of-the-peaks", "Main", "Creature — Dragon", 5),
        costed("cultivate", "Main", "Sorcery", 3),
    ];

    it("files a dragon one below its printed cost, everything else where it stands", () => {
        const groups = groupDeck(cards, "mana", "name", []);

        expect(groups.find((group) => group.key === "4")?.cards.map((card) => card.uuid)).toStrictEqual([
            "terror-of-the-peaks",
        ]);
        expect(groups.find((group) => group.key === "5")).toBeUndefined();
        expect(groups.find((group) => group.key === "3")?.cards.map((card) => card.uuid)).toStrictEqual(["cultivate"]);
    });

    it("files by print while the dragon leads nothing", () => {
        const groups = groupDeck(
            cards.filter((card) => card.zone === "Main"),
            "mana",
            "name",
            [],
        );

        expect(groups.find((group) => group.key === "5")?.cards.map((card) => card.uuid)).toStrictEqual([
            "terror-of-the-peaks",
        ]);
    });
});

describe("groupDeck by type with back-face lands", () => {
    const cards = [
        costed("forest", "Main", "Basic Land — Forest", 0),
        costed("branchloft-pathway", "Main", "Land // Land", 0),
        costed("jwari-disruption", "Main", "Instant // Land", 2),
        costed("shock", "Main", "Instant", 1),
        costed("parked-mdfc", "Maybe", "Sorcery // Land", 3),
    ];

    it("says what the land count grows to, on the land heading alone", () => {
        const groups = groupDeck(cards, "type", "name", []);
        const lands = groups.find((group) => group.key === "land");

        // The pathway is a land on its front face, so it is already among
        // the copies; the disruption stretches the count, the maybe-board
        // card does not — it is not in the deck.
        expect(lands?.copies).toBe(2);
        expect(lands?.withMdfcs).toBe(3);
        expect(groups.find((group) => group.key === "instant")?.withMdfcs).toBeUndefined();
    });

    it("stays quiet when the deck plays no optional faces", () => {
        const groups = groupDeck(
            cards.filter((card) => card.uuid !== "jwari-disruption" && card.uuid !== "parked-mdfc"),
            "type",
            "name",
            [],
        );

        expect(groups.find((group) => group.key === "land")?.withMdfcs).toBeUndefined();
    });
});

describe("groupDeck against the keys the collection listing files under", () => {
    const cards = FIXTURE.map((card) =>
        costedWithIdentity(card.name, card.type_line, card.mana_value, card.color_identity),
    );

    it.each([
        ["type", "type"],
        ["mana", "mana"],
        ["color", "color"],
    ] as const)("files every card under the server's %s key", (grouping, field) => {
        const groups = groupDeck(cards, grouping, "name", []);
        const filed = new Map(groups.flatMap((group) => group.cards.map((card) => [card.uuid, group.key])));

        for (const card of FIXTURE) expect([card.name, filed.get(card.name)]).toStrictEqual([card.name, card[field]]);
    });
});

describe("zoneOfGroup", () => {
    it("knows the zone where a group holds cards of one zone only", () => {
        expect(zoneOfGroup("creature", "type")).toBe("Main");
        expect(zoneOfGroup("untagged", "tag")).toBe("Main");
        expect(zoneOfGroup("zone:Maybe", "type")).toBe("Maybe");
        expect(zoneOfGroup("Side", "zone")).toBe("Side");
        expect(zoneOfGroup("3", "mana")).toBeNull();
        expect(zoneOfGroup("R", "color")).toBeNull();
    });
});

/**
 * A Main-zone slot with everything the type, mana and colour groupings read
 *
 * @param name the card's name, doubling as the slot's id
 * @param type its type line
 * @param manaValue its mana value
 * @param identity its colour identity letters
 *
 * @returns the slot
 */
function costedWithIdentity(name: string, type: string, manaValue: number, identity: string): DeckCardResponse {
    return {
        uuid: name,
        printing: `printing-${name}`,
        quantity: 1,
        zone: "Main",
        tags: [],
        card: { name, type_line: type, mana_value: manaValue, color_identity: identity },
    } as unknown as DeckCardResponse;
}
