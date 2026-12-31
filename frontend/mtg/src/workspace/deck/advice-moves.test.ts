import { QueryClient } from "@tanstack/react-query";
import { describe, expect, it, vi } from "vitest";
import type { DeckCardResponse, DeckResponse } from "src/api/generated";
import type { CutCandidate, Suggestion } from "src/api/graph-generated";
import type { Printing } from "src/utils/scryfall";
import { adviceMoves } from "src/workspace/deck/advice-moves";
import { AdvisorSession } from "src/workspace/deck/advisor-session";
import type { DeckWrites } from "src/workspace/deck/deck-source";
import { DeckStore } from "src/workspace/deck/deck-store";
import type { OpenDeck } from "src/workspace/deck/deck-store";

const printing = (name: string): Printing =>
    ({
        id: `print-${name}`,
        oracleId: name,
        name,
        typeLine: name === "Mountain" ? "Basic Land — Mountain" : "Artifact",
        colorIdentity: [],
        finishes: ["nonfoil", "foil"],
        legalities: {},
        priceEur: null,
        priceEurFoil: null,
    }) as unknown as Printing;

const entry = (name: string, quantity = 1, extra: Partial<DeckCardResponse> = {}): DeckCardResponse => ({
    uuid: `entry-${name}`,
    printing: `old-${name}`,
    quantity,
    zone: "Main",
    foil: false,
    tags: [],
    card: { name, oracle_id: name } as DeckCardResponse["card"],
    ...extra,
});

const suggestion = (name: string): Suggestion =>
    ({ oracle_id: name, name, type_line: printing(name).typeLine }) as unknown as Suggestion;
const cut = (name: string): CutCandidate => ({ oracle_id: name, name }) as unknown as CutCandidate;

/**
 * An open deck whose server answers nothing until `answer` is called, or refuses everything
 *
 * @param cards the Deck entries
 * @param role the role of the reader
 *
 * @returns the moves and what they do
 */
async function setUp(cards: Array<DeckCardResponse>, role = "Owner") {
    const calls: Array<string> = [];
    let answer = () => undefined as void;
    let refuse = () => undefined as void;
    const gate = new Promise<void>((resolve, reject) => {
        answer = resolve;
        refuse = () => reject(new Error("refused"));
    });
    gate.catch(() => undefined);
    const writes = new Proxy({} as DeckWrites, {
        get: (_, name: string) => async (request: DeckCardResponse) => {
            calls.push(name);
            await gate;
            return name === "add" ? { ...request, uuid: "filed", card: null, tags: [] } : {};
        },
    });
    const deck = { uuid: "d1", format: "commander", role, can_undo: true, can_redo: false } as unknown as DeckResponse;
    const client = new QueryClient();
    const store = new DeckStore({
        key: "member:d1",
        source: { read: async () => ({ deck, member: deck, cards, tags: [] }), writes },
        client,
        catalog: { resolve: async () => new Map(), search: async () => [] },
    });
    store.subscribe(() => undefined);
    await vi.waitFor(() => expect(store.getState().status).toBe("ready"));
    const open = () => store.getState() as OpenDeck;
    const session = new AdvisorSession({ deck: "d1", client, save: async () => undefined });
    const moves = adviceMoves(open, session);
    const shown = () => open().cards.map((one) => `${one.quantity} ${one.card?.name} ${one.zone}`);
    const accepted = () => session.getState().accepted;
    return { moves, shown, accepted, calls, answer, refuse };
}

describe("following the advisor", () => {
    it("shows an added card in the shared deck before the server answered, and no longer suggests it", async () => {
        const { moves, shown, accepted, answer } = await setUp([entry("Opt")]);
        const added = moves.add(suggestion("Sol Ring"), printing("Sol Ring"), 2);
        expect(shown()).toEqual(["1 Opt Main", "1 Sol Ring Main"]);
        expect(accepted()).toEqual(["Sol Ring"]);
        answer();
        expect(await added).toBe(true);
    });

    it("puts copies onto the Deck entry the card has, in whatever printing", async () => {
        const { moves, shown } = await setUp([entry("Mountain", 10)]);
        void moves.add(suggestion("Mountain"), printing("Mountain"), 2);
        expect(shown()).toEqual(["14 Mountain Main"]);
    });

    it("suggests a card again that the server refused", async () => {
        const { moves, shown, accepted, refuse } = await setUp([entry("Opt")]);
        const added = moves.add(suggestion("Sol Ring"), printing("Sol Ring"), 2);
        refuse();
        expect(await added).toBe(false);
        expect(shown()).toEqual(["1 Opt Main"]);
        expect(accepted()).toEqual([]);
    });

    it("parks a card in the maybeboard once, without taking it for played", async () => {
        const { moves, shown, accepted } = await setUp([]);
        void moves.park(suggestion("Sol Ring"), printing("Sol Ring"));
        void moves.park(suggestion("Sol Ring"), printing("Sol Ring"));
        expect(shown()).toEqual(["1 Sol Ring Maybe"]);
        expect(accepted()).toEqual([]);
    });

    it("swaps one copy at once", async () => {
        const { moves, shown, accepted } = await setUp([entry("Opt")]);
        void moves.swap(cut("Opt"), suggestion("Sol Ring"), printing("Sol Ring"));
        expect(shown()).toEqual(["1 Sol Ring Main"]);
        expect(accepted()).toEqual(["Sol Ring"]);
    });

    it("cuts one copy of the main deck and hands it out to be put back", async () => {
        const { moves, shown } = await setUp([entry("Opt", 1, { zone: "Maybe", uuid: "maybe" }), entry("Opt", 2)]);
        const { copy } = moves.cut(cut("Opt"))!;
        expect(shown()).toEqual(["1 Opt Maybe", "1 Opt Main"]);
        void moves.restore(copy);
        expect(shown()).toEqual(["1 Opt Maybe", "2 Opt Main"]);
    });

    it("answers nothing for a card that has left the main deck", async () => {
        const { moves } = await setUp([entry("Opt", 1, { zone: "Maybe" })]);
        expect(moves.cut(cut("Opt"))).toBeNull();
        expect(moves.swap(cut("Opt"), suggestion("Sol Ring"), printing("Sol Ring"))).toBeNull();
    });
});

describe("a package of cards", () => {
    const pack = [
        { suggestion: suggestion("Sol Ring"), printing: printing("Sol Ring") },
        { suggestion: suggestion("Mountain"), printing: printing("Mountain") },
    ];

    it("goes in at once with one request, onto the printings the deck has", async () => {
        const { moves, shown, accepted, calls } = await setUp([entry("Mountain", 3)]);
        void moves.addPackage(pack, 1);
        expect(shown()).toEqual(["8 Mountain Main", "1 Sol Ring Main"]);
        expect(accepted()).toEqual(["Sol Ring", "Mountain"]);
        await vi.waitFor(() => expect(calls).toEqual(["fill"]));
    });

    it("comes out with the Deck history of its owner", async () => {
        const { moves, accepted, calls, answer } = await setUp([entry("Mountain", 3)]);
        answer();
        await moves.addPackage(pack, 1);
        await moves.takeBackPackage(pack, 1);
        expect(calls).toEqual(["fill", "undo"]);
        expect(accepted()).toEqual([]);
    });

    it("comes out card by card for an Editor, who has no Deck history", async () => {
        const { moves, shown } = await setUp([entry("Mountain", 3)], "Editor");
        void moves.addPackage(pack, 1);
        void moves.takeBackPackage(pack, 1);
        expect(shown()).toEqual(["3 Mountain Main"]);
    });
});

describe("taking back an added card", () => {
    it("takes out as many copies as went in", async () => {
        const { moves, shown, accepted } = await setUp([entry("Mountain", 3)]);
        void moves.add(suggestion("Mountain"), printing("Mountain"), 1);
        void moves.takeBack(suggestion("Mountain"), 1);
        expect(shown()).toEqual(["3 Mountain Main"]);
        void moves.add(suggestion("Sol Ring"), printing("Sol Ring"), 1);
        void moves.takeBack(suggestion("Sol Ring"), 1);
        expect(shown()).toEqual(["3 Mountain Main"]);
        expect(accepted()).toEqual([]);
    });
});
