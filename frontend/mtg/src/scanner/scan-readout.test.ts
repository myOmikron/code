import { describe, expect, it } from "vitest";
import { describeCheck, formatMeasure, readoutSummary } from "./scan-readout";
import type { FrameReadout } from "./scan-readout";

/**
 * A frame's readout
 *
 * @param overrides what differs from a frame that produced candidates
 * @returns the readout
 */
function readout(overrides: Partial<FrameReadout> = {}): FrameReadout {
    return {
        sequence: 12,
        stage: "candidates",
        detection: { pass: "thorough", areaFraction: 0.5 },
        gate: null,
        ocr: { readings: [], resolved: "findar", kind: "fuzzy", distance: 2, late: false, skipped: "" },
        path: "name",
        agreement: {
            key: "brb/99/0",
            entries: [{ key: "brb/99/0", score: 0.4, named: true }],
            agreed: false,
            hits: 2,
            window: 4,
        },
        verification: null,
        outcome: "",
        leader: "Findar brb/99",
        timings: { detect: 300, gate: 10, ocr: 70, embed: 0, search: 1, references: 0, verify: 0 },
        milliseconds: 412.4,
        ...overrides,
    };
}

describe("frame readout", () => {
    it("writes a gate check as the comparison that decided it", () => {
        expect(
            describeCheck({
                shortcoming: "moving",
                measure: "motion",
                value: 0.0284,
                limit: 0.012,
                bound: "max",
                failed: true,
                refuses: true,
            }),
        ).toBe("motion 0.028 > 0.012");
        expect(
            describeCheck({
                shortcoming: "closer",
                measure: "area",
                value: 0.6,
                limit: 0.3,
                bound: "min",
                failed: false,
                refuses: true,
            }),
        ).toBe("area 0.6 >= 0.3");
        expect(formatMeasure(612.7)).toBe("613");
        expect(formatMeasure(Number.POSITIVE_INFINITY)).toBe("inf");
    });

    it("sums a refused frame up by the refusing checks that failed, leaving hints out", () => {
        const refused = readout({
            stage: "refused",
            gate: {
                checks: [
                    {
                        shortcoming: "moving",
                        measure: "motion",
                        value: 0.028,
                        limit: 0.012,
                        bound: "max",
                        failed: true,
                        refuses: true,
                    },
                    {
                        shortcoming: "dark",
                        measure: "mean",
                        value: 20,
                        limit: 45,
                        bound: "min",
                        failed: true,
                        refuses: false,
                    },
                ],
                rawMotion: 0.028,
                elapsed: 900,
            },
        });
        expect(readoutSummary(refused)).toBe("#12 · refused motion 0.028 > 0.012 · 412 ms");
    });

    it("sums a forming answer up by its path, name match and agreement", () => {
        expect(readoutSummary(readout())).toBe('#12 · name Findar brb/99 · fuzzy 2 "findar" · agree 1/2 · 412 ms');
    });
});
