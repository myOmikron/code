import { describe, expect, it } from "vitest";
import { everyYear, monthlyTimeline } from "src/utils/collection-stats";

describe("monthlyTimeline", () => {
    it("carries a collection through the months in which nothing was added", () => {
        const months = monthlyTimeline([
            { month: "2025-11", cards: 3, value: 12 },
            { month: "2026-02", cards: 5, value: 20 },
        ]);

        expect(months).toEqual([
            { month: "2025-10", cards: 0, value: 0 },
            { month: "2025-11", cards: 3, value: 12 },
            { month: "2025-12", cards: 3, value: 12 },
            { month: "2026-01", cards: 3, value: 12 },
            { month: "2026-02", cards: 5, value: 20 },
        ]);
    });

    it("shows a collection filed in one go as a rise from nothing", () => {
        expect(monthlyTimeline([{ month: "2026-01", cards: 60, value: 90 }])).toEqual([
            { month: "2025-12", cards: 0, value: 0 },
            { month: "2026-01", cards: 60, value: 90 },
        ]);
    });

    it("has nothing to show for an empty collection", () => {
        expect(monthlyTimeline([])).toEqual([]);
    });
});

describe("everyYear", () => {
    it("leaves a gap where no printing is from a year", () => {
        expect(
            everyYear([
                { key: "1998", cards: 2 },
                { key: "2001", cards: 7 },
            ]),
        ).toEqual([
            { key: "1998", cards: 2 },
            { key: "1999", cards: 0 },
            { key: "2000", cards: 0 },
            { key: "2001", cards: 7 },
        ]);
    });

    it("has no years for a collection without a known printing", () => {
        expect(everyYear([])).toEqual([]);
    });
});
