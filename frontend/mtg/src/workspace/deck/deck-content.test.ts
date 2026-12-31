import { describe, expect, it } from "vitest";
import type { DeckCardResponse, DeckResponse, DeckTagResponse } from "src/api/generated";
import {
    addCopies,
    assignTag,
    changeEntry,
    dropTag,
    moveCopies,
    putEntry,
    recordChange,
    setSettings,
    updateTag,
} from "src/workspace/deck/deck-content";
import type { DeckContent } from "src/workspace/deck/deck-content";

const card = (name: string) => ({ name }) as DeckCardResponse["card"];

const entry = (uuid: string, extra: Partial<DeckCardResponse> = {}): DeckCardResponse => ({
    uuid,
    printing: "sol-ring-c21",
    quantity: 1,
    zone: "Main",
    foil: false,
    tags: [],
    card: card("Sol Ring"),
    ...extra,
});

const tag = (uuid: string): DeckTagResponse => ({ uuid, name: uuid, color: "lime", icon: "bolt", deck: "d1" });

const member = {
    uuid: "d1",
    name: "Krenko",
    format: "commander",
    bracket: 2,
    can_undo: false,
    can_redo: true,
} as DeckResponse;

const content = (cards: Array<DeckCardResponse>, tags: Array<DeckTagResponse> = []): DeckContent => ({
    deck: member,
    member,
    cards,
    tags,
});

const counts = (value: DeckContent) => value.cards.map((slot) => [slot.uuid, slot.quantity]);

describe("putting copies into a deck", () => {
    const copies = { printing: "sol-ring-c21", quantity: 2, zone: "Main" as const, foil: false, card: null };

    it("raises the count of an alike Deck entry", () => {
        expect(counts(addCopies(content([entry("a")]), { ...copies, uuid: "new" }))).toEqual([["a", 3]]);
    });

    it("opens a Deck entry of its own for another zone, printing or finish", () => {
        const deck = content([entry("a")]);
        expect(counts(addCopies(deck, { ...copies, uuid: "new", zone: "Maybe" }))).toEqual([
            ["a", 1],
            ["new", 2],
        ]);
        expect(counts(addCopies(deck, { ...copies, uuid: "new", foil: true }))).toHaveLength(2);
        expect(counts(addCopies(deck, { ...copies, uuid: "new", printing: "sol-ring-ltc" }))).toHaveLength(2);
    });
});

describe("a Deck entry as the server answered it", () => {
    it("replaces what is there but keeps the card and the tags the answer leaves out", () => {
        const deck = content([entry("a", { tags: ["ramp"] })]);
        const [slot] = putEntry(deck, entry("a", { quantity: 4, card: null, tags: [] })).cards;
        expect(slot).toMatchObject({ quantity: 4, tags: ["ramp"], card: { name: "Sol Ring" } });
    });

    it("changes nothing when applied twice", () => {
        const deck = content([entry("a")]);
        const once = putEntry(deck, entry("b", { zone: "Maybe", quantity: 2 }));
        expect(putEntry(once, entry("b", { zone: "Maybe", quantity: 2 }))).toEqual(once);
    });
});

describe("changing a Deck entry", () => {
    it("sets its fields", () => {
        const [slot] = changeEntry(content([entry("a")]), "a", { quantity: 3, zone: "Side" }).cards;
        expect(slot).toMatchObject({ uuid: "a", quantity: 3, zone: "Side" });
    });

    it("removes it below one copy", () => {
        expect(changeEntry(content([entry("a"), entry("b", { foil: true })]), "a", { quantity: 0 }).cards).toHaveLength(
            1,
        );
    });

    it("folds it into the entry it becomes alike to, copies and tags", () => {
        const deck = content([
            entry("a", { zone: "Maybe", quantity: 2, tags: ["ramp"] }),
            entry("b", { tags: ["cut"] }),
        ]);
        const moved = changeEntry(deck, "a", { zone: "Main" });
        expect(moved.cards).toHaveLength(1);
        expect(moved.cards[0]).toMatchObject({ uuid: "b", quantity: 3, tags: ["cut", "ramp"] });
    });

    it("leaves the deck alone when the entry is gone", () => {
        const deck = content([entry("a")]);
        expect(changeEntry(deck, "gone", { quantity: 3 })).toBe(deck);
    });
});

describe("moving copies to another zone", () => {
    it("joins the alike Deck entry there, which gets the tags of both", () => {
        const deck = content([
            entry("a", { quantity: 3, tags: ["ramp"] }),
            entry("b", { zone: "Maybe", tags: ["cut"] }),
        ]);
        const moved = moveCopies(deck, "a", { zone: "Maybe", quantity: 2, uuid: "new" });
        expect(counts(moved)).toEqual([
            ["a", 1],
            ["b", 3],
        ]);
        expect(moved.cards[1]?.tags).toEqual(["cut", "ramp"]);
    });

    it("leaves the deck alone when the entry is gone", () => {
        const deck = content([entry("a")]);
        expect(moveCopies(deck, "gone", { zone: "Maybe", quantity: 1, uuid: "new" })).toBe(deck);
    });
});

describe("tags", () => {
    it("go on a card once and come off again", () => {
        const deck = content([entry("a")], [tag("ramp")]);
        const on = assignTag(assignTag(deck, "a", "ramp", true), "a", "ramp", true);
        expect(on.cards[0]?.tags).toEqual(["ramp"]);
        expect(assignTag(on, "a", "ramp", false).cards[0]?.tags).toEqual([]);
    });

    it("leave every card when they are deleted", () => {
        const deck = content([entry("a", { tags: ["ramp", "cut"] })], [tag("ramp"), tag("cut")]);
        const left = dropTag(deck, "ramp");
        expect(left.tags.map((one) => one.uuid)).toEqual(["cut"]);
        expect(left.cards[0]?.tags).toEqual(["cut"]);
    });

    it("take new names and colours", () => {
        const deck = content([], [tag("ramp")]);
        expect(updateTag(deck, "ramp", { name: "Mana", color: "red" }).tags[0]).toMatchObject({
            uuid: "ramp",
            name: "Mana",
            color: "red",
            icon: "bolt",
        });
    });
});

describe("the deck itself", () => {
    it("takes settings in everything that reads them", () => {
        const next = setSettings(content([]), { bracket: 4 });
        expect(next.deck.bracket).toBe(4);
        expect(next.member?.bracket).toBe(4);
    });

    it("can undo a recorded change and no longer redo", () => {
        expect(recordChange(content([])).member).toMatchObject({ can_undo: true, can_redo: false });
    });

    it("of a stranger has no Deck history to record in", () => {
        const deck = { ...content([]), member: null };
        expect(recordChange(deck)).toBe(deck);
    });
});
