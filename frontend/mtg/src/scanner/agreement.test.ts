import { describe, expect, it } from "vitest";
import { createAgreementTracker } from "./live-pipeline";
import type { AgreementTuning } from "./scanner-tuning";

/** Two frames of four must agree, as the scanner shipped before dhv-embed and an Admin can still set. */
const TWO_HITS: AgreementTuning = { window: 4, hits: 2, key: "printing" };

/**
 * Replays a run of frames and reports the frame that confirmed, counting from one.
 *
 * @param frames what each frame led with, `null` for a frame that found no card
 * @param limits how far back to count and how often a card must recur
 * @returns the confirming frame, or 0 when the run never confirmed
 */
function confirmsOn(
    frames: { id: string | null; score?: number; named?: boolean }[],
    limits: AgreementTuning = TWO_HITS,
): number {
    const tracker = createAgreementTracker();
    for (let frame = 0; frame < frames.length; frame += 1) {
        const seen = frames[frame];
        if (tracker.seen(seen.id, seen.score ?? 0.5, seen.named ?? false, limits)) return frame + 1;
    }
    return 0;
}

describe("agreement tracker", () => {
    it("confirms a card that leads two frames running", () => {
        expect(confirmsOn([{ id: "a" }, { id: "a" }])).toBe(2);
    });

    it("does not confirm a single frame", () => {
        expect(confirmsOn([{ id: "a" }])).toBe(0);
    });

    // A hand-held card drops out of detection between frames, and those frames say nothing about
    // which card it is. While they took a place in the window, the two agreeing frames were pushed
    // apart before they could be counted together and the card had to be presented again.
    it("confirms across frames that found no card", () => {
        expect(confirmsOn([{ id: "a" }, { id: null }, { id: null }, { id: null }, { id: "a" }])).toBe(5);
    });

    // One stray reading between two agreeing ones used to veto outright, and the card then had to
    // be presented again from scratch.
    it("confirms despite a single better-scoring reading in between", () => {
        expect(
            confirmsOn([
                { id: "a", score: 0.5 },
                { id: "b", score: 0.9 },
                { id: "a", score: 0.5 },
            ]),
        ).toBe(3);
    });

    // Whichever candidate repeats first wins, and it takes a repeat: two candidates trading the
    // lead confirm nothing, which is the state a shifting frame produces.
    it("confirms nothing while two candidates trade the lead", () => {
        expect(confirmsOn([{ id: "a" }, { id: "b" }])).toBe(0);
    });

    it("waits for a repeat rather than settling on the higher score", () => {
        expect(
            confirmsOn([
                { id: "b", score: 0.9 },
                { id: "a", score: 0.5 },
            ]),
        ).toBe(0);
    });

    // A name read off the card outranks a resemblance to it, whatever the numbers say.
    it("lets a named reading beat a better-scoring lookalike", () => {
        expect(
            confirmsOn([
                { id: "b", score: 0.9, named: false },
                { id: "a", score: 0.1, named: true },
                { id: "a", score: 0.1, named: true },
            ]),
        ).toBe(3);
    });

    it("refuses an unnamed leader while a named rival is in the window", () => {
        expect(
            confirmsOn([
                { id: "b", score: 0.1, named: true },
                { id: "a", score: 0.9, named: false },
                { id: "a", score: 0.9, named: false },
            ]),
        ).toBe(0);
    });

    it("forgets the window on reset", () => {
        const tracker = createAgreementTracker();
        expect(tracker.seen("a", 0.5, false, TWO_HITS)).toBe(false);
        tracker.reset();
        expect(tracker.seen("a", 0.5, false, TWO_HITS)).toBe(false);
    });
});

describe("agreement tracker defaults", () => {
    it("hands a single frame's leader to verification", () => {
        const tracker = createAgreementTracker();
        expect(tracker.seen("a", 0.5, false)).toBe(true);
    });

    it("still holds back a leader that a better-scoring frame in the window outranks", () => {
        const tracker = createAgreementTracker();
        expect(tracker.seen("a", 0.8, false)).toBe(true);
        expect(tracker.seen("b", 0.5, false)).toBe(false);
        expect(tracker.seen("c", 0.5, true)).toBe(true);
        expect(tracker.seen("a", 0.9, false)).toBe(false);
    });
});

describe("agreement tracker tuning", () => {
    it("asks for as many hits as the tuning says", () => {
        const tracker = createAgreementTracker();
        const limits = { window: 4, hits: 3, key: "printing" as const };
        expect(tracker.seen("a", 0.5, false, limits)).toBe(false);
        expect(tracker.seen("a", 0.5, false, limits)).toBe(false);
        expect(tracker.seen("a", 0.5, false, limits)).toBe(true);
    });

    it("counts only as far back as the window reaches, also after it shrinks", () => {
        const tracker = createAgreementTracker();
        tracker.seen("a", 0.5, false, { window: 4, hits: 2, key: "printing" });
        tracker.seen("b", 0.5, false, { window: 4, hits: 2, key: "printing" });
        tracker.seen("c", 0.5, false, { window: 4, hits: 2, key: "printing" });
        expect(tracker.seen("a", 0.5, false, { window: 2, hits: 2, key: "printing" })).toBe(false);
        expect(tracker.entries().map((entry) => entry.id)).toEqual(["c", "a"]);
    });

    it("lets a name path and a picture path that name the same card agree once keyed by name", () => {
        const byPrinting = createAgreementTracker();
        expect(byPrinting.seen("brb/99/0", 0.4, true, TWO_HITS)).toBe(false);
        expect(byPrinting.seen("plst/USG-111/0", 0.7, false, TWO_HITS)).toBe(false);
        const byName = createAgreementTracker();
        expect(byName.seen("name:Windfall", 0.4, true, TWO_HITS)).toBe(false);
        expect(byName.seen("name:Windfall", 0.7, false, TWO_HITS)).toBe(true);
    });
});
