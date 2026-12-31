import { describe, expect, it } from "vitest";
import type { DeckCardResponse } from "src/api/generated";
import type { CombosResponse, Diagnostics, SwapsResponse } from "src/api/graph-generated";
import { DEFAULT_ADVISOR_SETTINGS } from "src/utils/advisor-settings";
import { openCombos, protectedCards, readAdvice, tuned, untuned } from "src/workspace/deck/advice";
import type { AdviceInput } from "src/workspace/deck/advice";

const report = {
    deck_size: 99,
    lands: 37,
    buckets: [
        { bucket: "ramp", coverage: 8, low: 10, high: 12, default_low: 10, default_high: 12 },
        { bucket: "card_draw", coverage: 10, low: 9, high: 11, default_low: 9, default_high: 11 },
        { bucket: "synergy_wincon", coverage: 20, low: 18, high: 22, default_low: 18, default_high: 22 },
    ],
    types: [{ type: "Land", count: 37, low: 36, high: 38, default_low: 36, default_high: 38 }],
    curve: [0, 1, 2, 3, 4, 5, 6].map((mv) => ({ mv, count: 8, target: 8 })),
    themes: [{ theme: "tokens", label: "Tokens", share: 0.2, cards: 10 }],
} as unknown as Diagnostics;

const card = (name: string, buckets: Record<string, number> = {}) => ({
    oracle_id: name,
    name,
    type_line: "Artifact",
    cmc: 2,
    profile: { buckets, themes: [] },
});
const adding = (name: string, buckets?: Record<string, number>) => ({
    ...card(name, buckets),
    provenance: [
        { channel: "a", detail: "weak", score: 0.1 },
        { channel: "b", detail: "strong", score: 0.9 },
    ],
});
const cutting = (name: string) => ({
    ...card(name),
    reasons: [
        { code: "last-of-its-kind", text: "keeps" },
        { code: "rarely-played", text: "argues out" },
    ],
});
const answer = {
    suggestions: {
        commander: null,
        suggestions: [adding("Sol Ring", { ramp: 1 }), adding("Skullclamp", { card_draw: 1 })],
        groups: [
            { key: "staples", label: "Staples", suggestions: [adding("Sol Ring", { ramp: 1 })] },
            { key: "theme:x", label: "X", suggestions: [adding("Skullclamp", { card_draw: 1 })] },
        ],
        off_theme: [{ theme: "voltron", label: "Voltron", share: 0.4 }],
        notes: [{ code: "edhrec-pending", text: "" }],
    },
    cuts: [cutting("Opt"), cutting("Shock")],
    swaps: [{ cut: cutting("Divination") }, { cut: cutting("Opt") }],
} as unknown as SwapsResponse;

const main = (...names: Array<string>) =>
    names.map((name) => ({ zone: "Main", quantity: 1, card: { name, oracle_id: name } })) as Array<DeckCardResponse>;

const read = (input: Partial<AdviceInput> = {}) =>
    readAdvice({
        report,
        answer,
        settings: DEFAULT_ADVISOR_SETTINGS,
        accepted: [],
        cards: main("Opt", "Shock", "Divination"),
        diff: -5,
        cedh: false,
        filter: null,
        say: { why: (reason) => reason.detail, cut: (reason) => reason.text },
        ...input,
    });
const names = (list: Array<{ name: string }>) => list.map((one) => one.name);

describe("what the advisor proposes", () => {
    it("offers cards while the deck is short, each with its best reason", () => {
        const { moves } = read();
        expect(names(moves)).toEqual(["Sol Ring", "Skullclamp"]);
        expect(moves[0].fact).toBe("strong");
    });

    it("drops a card that was taken before the next answer is there", () => {
        const advice = read({ accepted: ["Sol Ring"] });
        expect(names(advice.moves)).toEqual(["Skullclamp"]);
        expect(names(advice.swipeMoves)).toEqual(["Skullclamp"]);
        expect(advice.groups.map((group) => group.key)).toEqual(["theme:x"]);
    });

    it("offers cuts while the deck is over, without those gone, kept or taken", () => {
        const over = { diff: 1 };
        expect(names(read(over).moves)).toEqual(["Opt", "Shock"]);
        expect(read(over).moves[0].fact).toBe("argues out");
        expect(names(read({ ...over, cards: main("Shock") }).moves)).toEqual(["Shock"]);
        const kept = { ...DEFAULT_ADVISOR_SETTINGS, kept: [{ oracle_id: "Opt", name: "Opt" }] };
        expect(names(read({ ...over, settings: kept }).moves)).toEqual(["Shock"]);
        expect(names(read({ ...over, accepted: ["Shock"] }).moves)).toEqual(["Opt"]);
    });

    it("offers a full deck only what something makes room for, swap partners among it", () => {
        const advice = read({ diff: 0 });
        expect(names(advice.moves)).toEqual(["Sol Ring"]);
        expect(names(advice.roomCuts)).toEqual(["Opt", "Shock", "Divination"]);
        expect(advice.settled).toBe(false);
        expect(advice.swipeMoves).toEqual([]);
    });

    it("is settled once a full deck has nothing left that helps", () => {
        expect(read({ diff: 0, accepted: ["Sol Ring"] }).settled).toBe(true);
        expect(read({ diff: -1, accepted: ["Sol Ring"] }).settled).toBe(false);
        expect(read({ diff: 0, answer: null }).settled).toBe(false);
    });

    it("keeps only the moves that help what the reader filters by", () => {
        expect(names(read({ filter: "bucket:ramp" }).moves)).toEqual(["Sol Ring"]);
    });

    it("names the themes of both answers", () => {
        expect(read().themeLabels).toEqual({ tokens: "Tokens", voltron: "Voltron" });
    });

    it("has nothing to say before the answers are there", () => {
        const advice = read({ report: null, answer: null });
        expect([advice.moves, advice.needs, advice.groups]).toEqual([[], [], []]);
    });
});

describe("what is never argued against", () => {
    it("is what was taken or kept, in one order for every Tab", () => {
        const settings = { ...DEFAULT_ADVISOR_SETTINGS, kept: [{ oracle_id: "b", name: "" }] };
        expect(protectedCards(settings, ["c", "a", "b"])).toEqual(["a", "b", "c"]);
        expect(protectedCards(settings, ["a", "c"])).toEqual(["a", "b", "c"]);
    });
});

describe("combos one card short", () => {
    it("leave the list as soon as their card is in the deck", () => {
        const combo = (id: string) => ({ id, missing_oracle_id: id, card_names: [id], missing: [id] });
        const combos = { complete: [], one_short: [combo("Opt"), combo("Sol Ring")], notes: [] };
        const left = openCombos(combos as unknown as CombosResponse, main("Opt"));
        expect(left.one_short.map((one) => one.id)).toEqual(["Sol Ring"]);
    });
});

describe("tuning a deck after a game", () => {
    const settings = { ...DEFAULT_ADVISOR_SETTINGS, debrief_at: "2030-01-01T00:00:00Z" };

    it("moves the targets and asks no more", () => {
        const next = tuned(settings, report, [{ problem: "slow", fix: "ramp" }]);
        expect(next.targets.buckets.ramp).toEqual({ low: 12, high: 14 });
        expect(next.directions).toEqual([{ problem: "slow", fix: "ramp" }]);
        expect(next.debrief_at).toBeNull();
    });

    it("replaces the earlier answer to the same problem", () => {
        const first = tuned(settings, report, [{ problem: "cards", fix: "draw" }]);
        const next = tuned(first, report, [{ problem: "cards", fix: "draw-over-ramp" }]);
        expect(next.targets.buckets.card_draw).toEqual({ low: 11, high: 13 });
        expect(next.targets.buckets.synergy_wincon).toBeUndefined();
        expect(next.directions).toEqual([{ problem: "cards", fix: "draw-over-ramp" }]);
    });

    it("goes back to where it was", () => {
        const direction = { problem: "slow", fix: "ramp" };
        const next = untuned(tuned(settings, report, [direction]), report, direction);
        expect(next.targets).toEqual(DEFAULT_ADVISOR_SETTINGS.targets);
        expect(next.directions).toEqual([]);
    });
});
