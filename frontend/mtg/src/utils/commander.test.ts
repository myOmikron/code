import { describe, expect, it } from "vitest";
import { canBeCommander, canLeadAlone, commanderCandidates } from "src/utils/commander";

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

describe("canLeadAlone", () => {
    it("accepts legendary creatures", () => {
        expect(canLeadAlone({ typeLine: "Legendary Creature — Nightmare Horror", oracleText: "" })).toBe(true);
    });

    it("rejects Backgrounds, which only join a commander", () => {
        expect(canLeadAlone({ typeLine: "Legendary Enchantment — Background", oracleText: "" })).toBe(false);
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
