import { describe, expect, it, vi } from "vitest";
import type { DeckCardResponse } from "src/api/generated";
import { changeLife, draw, inZone, newGame } from "src/utils/goldfish";
import type { GoldfishGame } from "src/utils/goldfish";
import { GoldfishTable } from "src/workspace/deck/goldfish-table";

const cards = Array.from({ length: 20 }, (_, index) => ({
    uuid: `entry-${index}`,
    printing: `printing-${index}`,
    zone: "Main",
    quantity: 1,
    foil: false,
    tags: [],
    card: { name: `Card ${index}` },
})) as unknown as Array<DeckCardResponse>;
const deal = () => newGame(cards, new Map(), 40);

/** @returns a shelf that keeps games like the browser's storage does: as text */
function shelf() {
    let text: string | null = null;
    return {
        load: () => (text === null ? null : (JSON.parse(text) as GoldfishGame)),
        save: (game: GoldfishGame | null) => {
            text = game === null ? null : JSON.stringify(game);
        },
    };
}

describe("a test game", () => {
    it("is told to everyone who shows it, and kept", () => {
        const kept = shelf();
        const table = new GoldfishTable(kept);
        const seen = vi.fn();
        table.subscribe(seen);

        table.reset(deal());
        table.apply((game) => changeLife(game, -3));

        expect(table.getState().game?.life).toBe(37);
        expect(seen).toHaveBeenCalledTimes(2);
        expect(new GoldfishTable(kept).getState().game?.life).toBe(37);
    });

    it("takes moves back one by one, with the cards that were being looked at", () => {
        const table = new GoldfishTable(shelf());
        table.reset(deal());
        expect(table.getState().undoable).toBe(false);

        table.look(3);
        table.apply((game) => draw(game, 1), { count: 2, reason: "look" });
        table.apply((game) => changeLife(game, -1));
        expect(table.getState().looking).toEqual({ count: 2, reason: "look" });

        table.undo();
        expect(table.getState().game?.life).toBe(40);
        table.undo();
        expect(inZone(table.getState().game!, "hand")).toHaveLength(7);
        expect(table.getState().looking).toEqual({ count: 3, reason: "look" });
        expect(table.getState().undoable).toBe(false);
    });

    it("does not remember a move that changed nothing", () => {
        const table = new GoldfishTable(shelf());
        table.reset(deal());
        table.apply((game) => game);
        expect(table.getState().undoable).toBe(false);
    });

    it("looks at no more cards than the library holds", () => {
        const table = new GoldfishTable(shelf());
        table.reset(deal());
        table.look(99);
        expect(table.getState().looking).toEqual({ count: 13, reason: "look" });
    });

    it("starts over without a way back into the game before", () => {
        const table = new GoldfishTable(shelf());
        table.reset(deal());
        table.look(2);
        table.apply((game) => changeLife(game, -1));
        table.reset(null);
        expect(table.getState()).toEqual({ game: null, looking: null, undoable: false });
        table.undo();
        expect(table.getState().game).toBeNull();
    });
});

describe("a game that was played on elsewhere", () => {
    it("is taken over", () => {
        const kept = shelf();
        const table = new GoldfishTable(kept);
        const game = deal();
        table.reset(game);
        table.apply((current) => changeLife(current, -1));

        kept.save(changeLife(game, -9));
        table.refresh();

        expect(table.getState().game?.life).toBe(31);
        expect(table.getState().undoable).toBe(false);
    });

    it("leaves the table alone while it is the same", () => {
        const table = new GoldfishTable(shelf());
        table.reset(deal());
        table.apply((game) => changeLife(game, -1));
        const before = table.getState();
        table.refresh();
        expect(table.getState()).toBe(before);
    });
});
