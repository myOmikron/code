import { describe, expect, it } from "vitest";
import type { DeckCardResponse, DeckZone } from "src/api/generated";
import { deckTail, parseDeckTail, shownCards, stackColumns, withZone } from "src/workspace/deck/deck-tab-view";

describe("what the URL of a cards Tab carries", () => {
    it("reads the links of the Classic layout", () => {
        expect(parseDeckTail("?group=mana&view=list&size=xs&sort=price&zone=Side&card=e1&physical=true")).toEqual({
            group: "mana",
            view: "list",
            size: "xs",
            sort: "price",
            zone: "Side",
            card: "e1",
            physical: true,
        });
    });

    it("ignores what it does not know", () => {
        expect(parseDeckTail("?group=price&view=&zones=Nowhere&other=1")).toEqual({});
        expect(parseDeckTail("")).toEqual({});
    });

    it("comes back as it was written", () => {
        const view = { view: "stack" as const, zones: ["Main", "Side"] as Array<DeckZone>, card: "e1" };
        expect(parseDeckTail(deckTail(view))).toEqual(view);
        expect(deckTail({ card: undefined })).toBe("");
    });
});

describe("the zones a cards Tab shows", () => {
    const all: Array<DeckZone> = ["Main", "Commander", "Maybe"];

    it("start with all of them, so that the first choice takes one away", () => {
        expect(withZone(undefined, "Maybe", all)).toEqual(["Main", "Commander"]);
    });

    it("are all again once each is chosen, and once none is", () => {
        expect(withZone(["Main", "Commander"], "Maybe", all)).toBeUndefined();
        expect(withZone(["Main"], "Main", all)).toBeUndefined();
    });
});

describe("the cards a cards Tab shows", () => {
    const entry = (uuid: string, name: string, zone: DeckZone, tags: Array<string> = []) =>
        ({ uuid, zone, tags, card: { name } }) as unknown as DeckCardResponse;
    const cards = [
        entry("1", "Sol Ring", "Main", ["ramp"]),
        entry("2", "Opt", "Main"),
        entry("3", "Sol Talisman", "Maybe", ["ramp"]),
    ];
    const names = (filter: Parameters<typeof shownCards>[1]) =>
        shownCards(cards, filter).map((slot) => slot.card?.name);

    it("are in the shown zones, match the search and belong to the remark", () => {
        expect(names({ query: "", focus: null })).toEqual(["Sol Ring", "Opt", "Sol Talisman"]);
        expect(names({ query: " sol ", focus: null })).toEqual(["Sol Ring", "Sol Talisman"]);
        expect(names({ zones: ["Main"], query: "sol", focus: null })).toEqual(["Sol Ring"]);
        expect(names({ query: "", focus: { label: "", names: ["Opt"], uuids: ["3"] } })).toEqual([
            "Opt",
            "Sol Talisman",
        ]);
    });

    it("carry one of the chosen tags, on top of what else narrows the Tab", () => {
        expect(names({ query: "", focus: null, tags: ["ramp"] })).toEqual(["Sol Ring", "Sol Talisman"]);
        expect(names({ zones: ["Main"], query: "", focus: null, tags: ["ramp"] })).toEqual(["Sol Ring"]);
        expect(names({ query: "", focus: null, tags: ["untagged"] })).toEqual(["Opt"]);
        expect(names({ query: "", focus: null, tags: [] })).toHaveLength(3);
    });
});

describe("the columns of stacks", () => {
    it("follow the width of the Tab, two side by side in a narrow one", () => {
        expect(stackColumns(296, "m")).toBe(2);
        expect(stackColumns(296, "xl")).toBe(1);
        expect(stackColumns(1400, "m")).toBe(7);
        expect(stackColumns(1400, "xl")).toBe(4);
        expect(stackColumns(0, "m")).toBe(2);
    });
});
