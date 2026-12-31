import { describe, expect, it } from "vitest";
import type { DeckCardResponse, DeckTagResponse } from "src/api/generated";
import { isSnowSource } from "src/utils/card-types";
import { deckStats } from "src/utils/deck-stats";

const RAMP: DeckTagResponse = { uuid: "tag-ramp", name: "Ramp", color: "lime", icon: "ramp", deck: null };
const WINCON: DeckTagResponse = {
    uuid: "tag-wincon",
    name: "Wincon",
    color: "fuchsia",
    icon: "trophy",
    deck: "deck",
};

/**
 * A slot, with only what the counting reads
 *
 * @param uuid the slot's id
 * @param card the catalog data behind it
 * @param card.type its type line
 * @param card.cost its mana cost, as Scryfall spells it
 * @param card.manaValue what that cost adds up to
 * @param card.identity its colour identity
 * @param card.produces the mana it makes, none by default
 * @param tags the tags on it
 * @param zone which zone it sits in, the main deck by default
 *
 * @returns the slot
 */
function slot(
    uuid: string,
    card: { type: string; cost: string; manaValue: number; identity: string; produces?: Array<string> },
    tags: Array<string>,
    zone: DeckCardResponse["zone"] = "Main",
): DeckCardResponse {
    return {
        uuid,
        printing: `printing-${uuid}`,
        quantity: 1,
        zone,
        tags,
        foil: false,
        card: {
            name: uuid,
            type_line: card.type,
            mana_cost: card.cost,
            mana_value: card.manaValue,
            color_identity: card.identity,
            produced_mana: card.produces ?? [],
            rarity: "Common",
            set_code: "tst",
            price_eur_cents: 100,
            image_small: null,
        },
    } as unknown as DeckCardResponse;
}

const CARDS = [
    slot("sol-ring", { type: "Artifact", cost: "{1}", manaValue: 1, identity: "" }, [RAMP.uuid]),
    slot("cultivate", { type: "Sorcery", cost: "{2}{G}", manaValue: 3, identity: "G" }, [RAMP.uuid]),
    slot("thoracle", { type: "Creature — Merfolk", cost: "{U}{U}", manaValue: 2, identity: "U" }, [
        RAMP.uuid,
        WINCON.uuid,
    ]),
    slot("hydra", { type: "Creature — Hydra", cost: "{G}{U}", manaValue: 2, identity: "GU" }, []),
    slot("island", { type: "Land", cost: "", manaValue: 0, identity: "" }, []),
];

describe("deckStats splits", () => {
    const stats = deckStats(CARDS, ["U", "G"], [RAMP, WINCON]);

    it("keeps the undivided curve as the sum of every split", () => {
        for (const bucket of stats.manaCurveSplit.bars.colors) {
            const split = bucket.segments.reduce((sum, segment) => sum + segment.cards, 0);
            expect(split).toBe(stats.manaCurve.find((entry) => entry.key === bucket.key)?.cards ?? 0);
        }
    });

    it("files a gold card under multicolor and a land nowhere on the curve", () => {
        const two = stats.manaCurveSplit.bars.colors.find((bucket) => bucket.key === "2");

        expect(two?.segments.find((segment) => segment.key === "multicolor")?.cards).toBe(1);
        expect(stats.manaCurveSplit.segments.colors).not.toContain("land");
        expect(stats.manaCurve.find((bucket) => bucket.key === "0")?.cards ?? 0).toBe(0);
    });

    it("splits the curve by tag, counting a card under each tag it carries", () => {
        const two = stats.manaCurveSplit.bars.tags.find((bucket) => bucket.key === "2");

        expect(stats.manaCurveSplit.segments.tags).toStrictEqual([RAMP.uuid, WINCON.uuid, "untagged"]);
        expect(two?.segments.find((segment) => segment.key === RAMP.uuid)?.cards).toBe(1);
        expect(two?.segments.find((segment) => segment.key === WINCON.uuid)?.cards).toBe(1);
        expect(two?.segments.find((segment) => segment.key === "untagged")?.cards).toBe(1);
    });

    it("splits the pips by the same cuts", () => {
        const blue = stats.pipsSplit.bars.tags.find((bucket) => bucket.key === "U");

        expect(stats.pips.find((bucket) => bucket.key === "U")?.cards).toBe(3);
        expect(blue?.segments.find((segment) => segment.key === RAMP.uuid)?.cards).toBe(2);
        expect(blue?.segments.find((segment) => segment.key === "untagged")?.cards).toBe(1);
    });

    it("splits the card types by colour, lands included", () => {
        const creatures = stats.typesSplit.bars.colors.find((bucket) => bucket.key === "creature");
        const lands = stats.typesSplit.bars.colors.find((bucket) => bucket.key === "land");

        expect(stats.typesSplit.bars.colors.map((bucket) => bucket.key)).toStrictEqual(
            stats.types.map((bucket) => bucket.key),
        );
        expect(creatures?.segments.find((segment) => segment.key === "U")?.cards).toBe(1);
        expect(creatures?.segments.find((segment) => segment.key === "multicolor")?.cards).toBe(1);
        expect(lands?.segments.find((segment) => segment.key === "colorless")?.cards).toBe(1);
    });

    it("splits the rarities by card type", () => {
        const common = stats.raritiesSplit.bars.types.find((bucket) => bucket.key === "common");

        expect(stats.rarities).toStrictEqual([{ key: "common", cards: 5 }]);
        expect(common?.segments.find((segment) => segment.key === "creature")?.cards).toBe(2);
        expect(common?.segments.find((segment) => segment.key === "land")?.cards).toBe(1);
    });

    it("offers the undivided view as a single layer", () => {
        expect(stats.manaCurveSplit.segments.all).toStrictEqual(["all"]);
    });
});

describe("deckStats and snow", () => {
    const SNOW = [
        slot("blizzard-brawl", { type: "Snow Sorcery", cost: "{G}{S}", manaValue: 2, identity: "G" }, [RAMP.uuid]),
        slot(
            "snow-forest",
            { type: "Basic Snow Land — Forest", cost: "", manaValue: 0, identity: "G", produces: ["G"] },
            [],
        ),
        slot("forest", { type: "Basic Land — Forest", cost: "", manaValue: 0, identity: "G", produces: ["G"] }, []),
    ];

    it("counts Snow pips against Snow sources, a Snow-Covered Forest being a green source as well", () => {
        const stats = deckStats(SNOW, ["G"], [RAMP]);

        expect(stats.pips).toStrictEqual([
            { key: "G", cards: 1 },
            { key: "S", cards: 1 },
        ]);
        expect(stats.manaSources).toStrictEqual([
            { key: "G", cards: 2 },
            { key: "S", cards: 1 },
        ]);
    });

    it("splits the Snow pips by tag like any colour", () => {
        const stats = deckStats(SNOW, ["G"], [RAMP]);
        const snow = stats.pipsSplit.bars.tags.find((bucket) => bucket.key === "S");

        expect(snow?.segments.find((segment) => segment.key === RAMP.uuid)?.cards).toBe(1);
        expect(stats.tagStats.find((tag) => tag.key === RAMP.uuid)?.pips).toStrictEqual([
            { key: "G", cards: 1 },
            { key: "S", cards: 1 },
        ]);
    });

    it("shows Snow sources without a Snow pip, but draws no Snow bar for the pips", () => {
        const stats = deckStats(SNOW.slice(1), ["G"]);

        expect(stats.manaSources.find((bucket) => bucket.key === "S")?.cards).toBe(1);
        expect(stats.pipsSplit.bars.all.map((bucket) => bucket.key)).toStrictEqual(["G"]);
    });

    it("leaves Snow out of a deck that has none", () => {
        const stats = deckStats(CARDS, ["U", "G"]);

        expect(stats.pips.map((bucket) => bucket.key)).toStrictEqual(["U", "G"]);
        expect(stats.manaSources.map((bucket) => bucket.key)).toStrictEqual(["U", "G"]);
    });
});

describe("isSnowSource", () => {
    it("reads the supertype on any face of a card that makes mana", () => {
        expect(isSnowSource("Basic Snow Land — Forest", ["G"])).toBe(true);
        expect(isSnowSource("Instant // Snow Land — Island", ["U"])).toBe(true);
        expect(isSnowSource("Snow Artifact", ["C"])).toBe(true);
    });

    it("knows a snow card that makes no mana is no source", () => {
        expect(isSnowSource("Snow Creature — Troll Warrior", [])).toBe(false);
    });

    it("ignores the word anywhere but the supertypes", () => {
        expect(isSnowSource("Land — Snowfield", ["W"])).toBe(false);
        expect(isSnowSource("Basic Land — Forest", ["G"])).toBe(false);
    });
});

describe("deckStats by tag", () => {
    const stats = deckStats(CARDS, ["U", "G"], [RAMP, WINCON]);

    it("lists the tags in the deck's order, untagged last", () => {
        expect(stats.tagStats.map((tag) => tag.key)).toStrictEqual([RAMP.uuid, WINCON.uuid, "untagged"]);
    });

    it("counts what a tag holds", () => {
        const ramp = stats.tagStats.find((tag) => tag.key === RAMP.uuid);

        expect(ramp?.cards).toBe(3);
        expect(ramp?.lands).toBe(0);
        expect(ramp?.averageManaValue).toBeCloseTo(2);
        expect(ramp?.value).toBeCloseTo(3);
        expect(ramp?.pips.find((pip) => pip.key === "U")?.cards).toBe(2);
    });

    it("keeps the lands of the untagged cards apart from their curve", () => {
        const untagged = stats.tagStats.find((tag) => tag.key === "untagged");

        expect(untagged?.cards).toBe(2);
        expect(untagged?.lands).toBe(1);
        expect(untagged?.averageManaValue).toBeCloseTo(2);
    });

    it("knows nothing but the untagged cards while the deck was handed no tags", () => {
        const untagged = deckStats(CARDS, ["U", "G"]);

        expect(untagged.tagStats.map((tag) => tag.key)).toStrictEqual(["untagged"]);
        expect(untagged.manaCurveSplit.segments.tags).toStrictEqual(["untagged"]);
    });
});

describe("deckStats under an eminence", () => {
    const dragons = [
        slot(
            "The Ur-Dragon",
            { type: "Legendary Creature — Dragon Avatar", cost: "{4}{W}{U}{B}{R}{G}", manaValue: 9, identity: "WUBRG" },
            [],
            "Commander",
        ),
        slot("terror-of-the-peaks", { type: "Creature — Dragon", cost: "{3}{R}{R}", manaValue: 5, identity: "R" }, []),
        slot("cultivate", { type: "Sorcery", cost: "{2}{G}", manaValue: 3, identity: "G" }, []),
    ];
    const stats = deckStats(dragons);

    it("files a dragon one below its printed cost, everything else where it stands", () => {
        expect(stats.eminence).toBe(true);
        expect(stats.manaCurve.find((bucket) => bucket.key === "4")?.cards).toBe(1);
        expect(stats.manaCurve.find((bucket) => bucket.key === "5")?.cards).toBe(0);
        expect(stats.manaCurve.find((bucket) => bucket.key === "3")?.cards).toBe(1);
    });

    it("averages what the deck pays, the commander's own discount included", () => {
        expect(stats.averageManaValue).toBeCloseTo((8 + 4 + 3) / 3);
    });

    it("counts by print while the dragon leads nothing", () => {
        const alone = deckStats(dragons.filter((card) => card.zone === "Main"));

        expect(alone.eminence).toBe(false);
        expect(alone.manaCurve.find((bucket) => bucket.key === "5")?.cards).toBe(1);
    });
});

describe("deckStats List value", () => {
    const sideboard = slot("pyroblast", { type: "Instant", cost: "{R}", manaValue: 1, identity: "R" }, [], "Side");
    const companion = slot(
        "lurrus",
        { type: "Creature", cost: "{3}{W}", manaValue: 4, identity: "W" },
        [],
        "Companion",
    );
    const maybe = slot("lotus", { type: "Artifact", cost: "{0}", manaValue: 0, identity: "" }, [], "Maybe");
    const plain = slot("crypt", { type: "Artifact", cost: "{0}", manaValue: 0, identity: "" }, []);
    const foil = {
        ...plain,
        foil: true,
        card: { ...(plain.card as NonNullable<DeckCardResponse["card"]>), price_eur_foil_cents: 500 },
    } as DeckCardResponse;

    it("covers the main deck, command zone, companion and sideboard, never the maybe board", () => {
        const stats = deckStats([...CARDS, sideboard, companion, maybe]);

        expect(stats.marketValue).toBe(7);
        expect(stats.totalCards).toBe(5);
    });

    it("prices a foil copy at the foil price", () => {
        const stats = deckStats([foil]);

        expect(stats.marketValue).toBe(5);
    });
});
