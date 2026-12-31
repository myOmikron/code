import { beforeEach, describe, expect, it } from "vitest";
import type { BracketRulesResponse, DeckCardResponse, FormatRulesResponse } from "src/api/generated";
import { claimBrackets } from "src/workspace/deck/bracket-claim";
import type { BracketClaimOptions } from "src/workspace/deck/bracket-claim";
import type { OpenDeck } from "src/workspace/deck/deck-store";

const BRACKETS = [1, 2, 3, 4].map((number) => ({
    number,
    slug: `b${number}`,
    max_game_changers: [0, 0, 3, null][number - 1],
    max_fast_mana: null,
    mass_land_denial: true,
    extra_turns: "any",
    combos: number === 4 ? "any" : "none",
})) as unknown as Array<BracketRulesResponse>;

const FORMATS = [
    { slug: "commander", deck_size: { kind: "exactly", cards: 100 }, has_brackets: true },
    { slug: "modern", deck_size: { kind: "at-least", cards: 60 }, has_brackets: false },
] as unknown as Array<FormatRulesResponse>;

const settle = () => new Promise((done) => setTimeout(done));

let bracket: number | null;
let claims: Array<number>;
let said: Array<number>;
let combos: BracketClaimOptions["combos"];
let tell: (open: OpenDeck) => void;

/**
 * Has the deck read with this many cards
 *
 * @param quantity the cards
 * @param extra what else is different
 * @param extra.gameChanger whether they are a Game Changer
 * @param extra.edit whether the reader may change the deck
 * @param extra.format the deck's format
 */
async function read(quantity: number, extra: { gameChanger?: boolean; edit?: boolean; format?: string } = {}) {
    const { gameChanger = false, edit = true, format = "commander" } = extra;
    const card = { name: "Goblin", oracle_id: "goblin", game_changer: gameChanger };
    tell({
        deck: { format, bracket },
        cards: [{ uuid: "a", printing: "p", zone: "Main", quantity, card, tags: [] } as unknown as DeckCardResponse],
        edit: edit
            ? {
                  setBracket: async (next: number) => {
                      claims.push(next);
                      bracket = next;
                      return true;
                  },
              }
            : null,
    } as unknown as OpenDeck);
    await settle();
}

beforeEach(() => {
    bracket = null;
    claims = [];
    said = [];
    combos = async () => [];
    claimBrackets(
        { watch: (listener) => ((tell = listener), () => undefined) },
        {
            rules: async () => ({ formats: FORMATS, brackets: BRACKETS }),
            combos: (deck, names) => combos(deck, names),
            onClaim: (next) => said.push(next),
        },
    );
});

describe("the Bracket claim of a deck that becomes full", () => {
    it("is what its cards play as, said once", async () => {
        await read(99);
        expect(claims).toEqual([]);
        await read(100, { gameChanger: true });
        await read(100, { gameChanger: true });
        expect(claims).toEqual([3]);
        expect(said).toEqual([3]);
    });

    it("counts the combos", async () => {
        combos = async () => [["Goblin", "Kiki"]];
        await read(99);
        await read(100);
        expect(claims).toEqual([4]);
    });

    it("leaves a deck alone that was full when it was opened", async () => {
        await read(100);
        await read(101);
        expect(claims).toEqual([]);
    });

    it("stays away once it was cleared, until the deck is filled again", async () => {
        await read(99);
        await read(100);
        bracket = null;
        await read(100);
        expect(claims).toHaveLength(1);
        await read(99);
        await read(100);
        expect(claims).toHaveLength(2);
    });

    it("leaves a claim alone", async () => {
        bracket = 1;
        await read(99);
        await read(100);
        bracket = null;
        await read(100);
        expect(claims).toEqual([]);
    });

    it("is only made by a reader who may edit, in a format with brackets", async () => {
        await read(99, { edit: false });
        await read(100, { edit: false });
        await read(59, { format: "modern" });
        await read(60, { format: "modern" });
        expect(claims).toEqual([]);
    });

    it("waits for the combos, and asks again after a failure", async () => {
        combos = () => Promise.reject(new Error("the graph is away"));
        await read(99);
        await read(100);
        expect(claims).toEqual([]);
        combos = async () => [];
        await read(100);
        expect(claims).toEqual([2]);
    });

    it("reads the deck as it is by the time the combos are known", async () => {
        let answer: (found: Array<Array<string>>) => void = () => undefined;
        combos = () => new Promise((done) => (answer = done));
        await read(99);
        await read(100);
        const late = answer;
        await read(98);
        late([]);
        await settle();
        expect(claims).toEqual([]);
    });
});
