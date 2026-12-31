import { describe, expect, it } from "vitest";
import { ticksUpTo } from "src/utils/chart-ticks";

describe("ticksUpTo", () => {
    it("ends at a round number above the highest value", () => {
        expect(ticksUpTo(1381, 2)).toEqual([0, 1000, 2000]);
        expect(ticksUpTo(812, 4)).toEqual([0, 250, 500, 750, 1000]);
    });

    it("ends as soon as the highest value is covered", () => {
        expect(ticksUpTo(1100, 4)).toEqual([0, 500, 1000, 1500]);
        expect(ticksUpTo(20, 4)).toEqual([0, 5, 10, 15, 20]);
    });

    it("goes below one for small amounts", () => {
        expect(ticksUpTo(0.3, 2)).toEqual([0, 0.2, 0.4]);
    });

    it("counts in whole steps where halves make no sense", () => {
        expect(ticksUpTo(1, 4, true)).toEqual([0, 1]);
        expect(ticksUpTo(9, 4, true)).toEqual([0, 5, 10]);
    });

    it("still has a scale where everything is zero", () => {
        expect(ticksUpTo(0, 2)).toEqual([0, 1]);
    });
});
