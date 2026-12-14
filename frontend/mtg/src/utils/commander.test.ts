import { describe, expect, it } from "vitest";
import { canBeCommander, canPair, commanderCandidates } from "src/utils/commander";

describe("canBeCommander", () => {
    it("accepts legendary creatures", () => {
        expect(canBeCommander({ typeLine: "Legendary Creature — Human Wizard", oracleText: "" })).toBe(true);
    });

    it("accepts legendary Backgrounds", () => {
        expect(canBeCommander({ typeLine: "Legendary Enchantment — Background", oracleText: "" })).toBe(true);
    });

    it("accepts cards whose rules text grants the permission", () => {
        expect(
            canBeCommander({
                typeLine: "Legendary Planeswalker — Jeska",
                oracleText: "Jeska, Thrice Reborn can be your commander.",
            }),
        ).toBe(true);
    });

    it("rejects other cards", () => {
        expect(canBeCommander({ typeLine: "Creature — Bear", oracleText: "" })).toBe(false);
        expect(canBeCommander({ typeLine: "Legendary Artifact", oracleText: "Indestructible" })).toBe(false);
    });
});

describe("canPair", () => {
    const card = (name: string, typeLine: string, oracleText: string) => ({ name, typeLine, oracleText });
    const thrasios = card(
        "Thrasios, Triton Hero",
        "Legendary Creature — Merfolk Wizard",
        "{4}: Scry 1.\nPartner (You can have two commanders if both have partner.)",
    );
    const tymna = card(
        "Tymna the Weaver",
        "Legendary Creature — Human Cleric",
        "Lifelink\nPartner (You can have two commanders if both have partner.)",
    );
    const pir = card(
        "Pir, Imaginative Rascal",
        "Legendary Creature — Human",
        "Partner with Toothy, Imaginary Friend (When this creature enters, target player may put Toothy into their hand from their library, then shuffle.)",
    );
    const toothy = card(
        "Toothy, Imaginary Friend",
        "Legendary Creature — Illusion",
        "Partner with Pir, Imaginative Rascal (When this creature enters, target player may put Pir into their hand from their library, then shuffle.)",
    );
    const will = card(
        "Will the Wise",
        "Legendary Creature — Human Wizard",
        "Friends forever (You can have two commanders if both have friends forever.)",
    );
    const mike = card(
        "Mike, the Dungeon Master",
        "Legendary Creature — Human",
        "Friends forever (You can have two commanders if both have friends forever.)",
    );
    const wilson = card(
        "Wilson, Refined Grizzly",
        "Legendary Creature — Bear Warrior",
        "Choose a Background (You can have a Background as a second commander.)",
    );
    const giants = card(
        "Raised by Giants",
        "Legendary Enchantment — Background",
        "Commander creatures you own have base power and toughness 10/10.",
    );
    const doctor = card("The Tenth Doctor", "Legendary Creature — Time Lord Doctor", "Allons-y!");
    const rose = card(
        "Rose Tyler",
        "Legendary Creature — Human",
        "Doctor's companion (You can have two commanders if the other is the Doctor.)",
    );
    const umbris = card("Umbris, Fear Manifest", "Legendary Creature — Nightmare Horror", "");

    it("pairs two partners", () => expect(canPair(thrasios, tymna)).toBe(true));
    it("pairs Partner with only with the named card", () => {
        expect(canPair(pir, toothy)).toBe(true);
        expect(canPair(pir, thrasios)).toBe(false);
    });
    it("pairs Friends forever", () => expect(canPair(will, mike)).toBe(true));
    it("keeps the partner groups apart", () => expect(canPair(will, thrasios)).toBe(false));
    it("pairs a Background with a commander that chooses one, either way round", () => {
        expect(canPair(wilson, giants)).toBe(true);
        expect(canPair(giants, wilson)).toBe(true);
    });
    it("pairs the Doctor with a companion", () => expect(canPair(doctor, rose)).toBe(true));
    it("pairs nothing with a commander that takes no second one", () => {
        expect(canPair(umbris, thrasios)).toBe(false);
        expect(canPair(umbris, giants)).toBe(false);
    });
});

describe("commanderCandidates", () => {
    const umbris = {
        zone: "Main",
        card: { name: "Umbris, Fear Manifest", type_line: "Legendary Creature — Nightmare Horror" },
    };
    const toxrill = {
        zone: "Main",
        card: { name: "Toxrill, the Corrosive", type_line: "Legendary Creature — Slug Horror" },
    };
    const bear = { zone: "Main", card: { name: "Grizzly Bears", type_line: "Creature — Bear" } };
    const background = {
        zone: "Main",
        card: { name: "Raised by Giants", type_line: "Legendary Enchantment — Background" },
    };

    it("finds the legendary creatures in the main deck, by name", () => {
        expect(commanderCandidates([toxrill, bear, background, umbris])).toEqual([toxrill, umbris]);
    });

    it("finds nothing once a commander is set", () => {
        expect(commanderCandidates([{ ...toxrill, zone: "Commander" }, umbris])).toEqual([]);
    });
});
