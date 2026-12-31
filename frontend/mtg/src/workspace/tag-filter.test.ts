import { describe, expect, it } from "vitest";
import { UNTAGGED } from "src/utils/deck-stats";
import { askedTags, hasChosenTag, offeredTagFilter, tagCounts } from "src/workspace/tag-filter";

describe("the cards of a tag filter", () => {
    it("have at least one of the chosen tags, all without a choice", () => {
        expect(hasChosenTag(["ramp", "draw"], ["draw", "removal"])).toBe(true);
        expect(hasChosenTag(["ramp"], ["draw", "removal"])).toBe(false);
        expect(hasChosenTag([], ["draw"])).toBe(false);
        expect(hasChosenTag(["ramp"], [])).toBe(true);
    });

    it("may also be those without a tag, together with others", () => {
        expect(hasChosenTag([], [UNTAGGED])).toBe(true);
        expect(hasChosenTag(["ramp"], [UNTAGGED])).toBe(false);
        expect(hasChosenTag(["ramp"], [UNTAGGED, "ramp"])).toBe(true);
    });
});

describe("a tag filter whose tags changed", () => {
    it("lets go of a deleted tag, so that it hides no cards", () => {
        const tags = [{ uuid: "ramp" }, { uuid: "draw" }];
        expect(offeredTagFilter(["gone", "ramp"], tags)).toEqual(["ramp"]);
        expect(offeredTagFilter(["gone"], tags)).toEqual([]);
    });

    it("names its tags in the order they are listed, the cards without one last", () => {
        const tags = [{ uuid: "ramp" }, { uuid: "draw" }];
        expect(offeredTagFilter([UNTAGGED, "draw", "ramp"], tags)).toEqual(["ramp", "draw", UNTAGGED]);
    });
});

describe("a tag filter as the server is asked for it", () => {
    it("names the tags, and the cards without one apart from them", () => {
        expect(askedTags(["ramp", UNTAGGED, "draw"])).toEqual({ tags: "ramp,draw", untagged: true });
        expect(askedTags(["ramp"])).toEqual({ tags: "ramp" });
        expect(askedTags([UNTAGGED])).toEqual({ untagged: true });
    });

    it("is not asked for without a choice", () => {
        expect(askedTags([])).toEqual({});
    });
});

describe("the number of cards per tag", () => {
    it("counts every copy, a card with two tags under both", () => {
        const counts = tagCounts([
            { quantity: 1, tags: ["ramp", "draw"] },
            { quantity: 3, tags: ["draw"] },
            { quantity: 20, tags: [] },
        ]);
        expect(counts).toEqual({ ramp: 1, draw: 4, [UNTAGGED]: 20 });
    });
});
