import { describe, expect, it } from "vitest";
import { matchCommands } from "src/workspace/commands";

const command = (label: string, group = "decks", hint?: string) => ({
    id: label,
    label,
    group,
    hint,
    run: () => undefined,
});

describe("matchCommands", () => {
    const all = [
        command("Krenko Goblins"),
        command("Atraxa", "decks", "Commander"),
        command("Layout zurücksetzen", "actions"),
    ];

    it("shows everything without a query", () => {
        expect(matchCommands(all, " ")).toEqual(all);
    });

    it("shows only the first of each group without a query, so that every group is in sight", () => {
        const decks = ["a", "b", "c"].map((label) => command(label));
        const labels = matchCommands([...decks, command("Undo", "actions")], "", 2).map((entry) => entry.label);
        expect(labels).toEqual(["a", "b", "Undo"]);
    });

    it("needs every word, in any order and any case", () => {
        expect(matchCommands(all, "gob kren").map((entry) => entry.label)).toEqual(["Krenko Goblins"]);
        expect(matchCommands(all, "gob atraxa")).toEqual([]);
    });

    it("reads over accents and looks into the hint", () => {
        expect(matchCommands(all, "zuruck")).toHaveLength(1);
        expect(matchCommands(all, "commander")).toHaveLength(1);
    });

    it("puts what starts with the query first within its group", () => {
        const decks = [command("Big Red"), command("Red Deck Wins"), command("Red X", "actions")];
        expect(matchCommands(decks, "red").map((entry) => entry.label)).toEqual(["Red Deck Wins", "Big Red", "Red X"]);
    });
});
