import { describe, expect, it } from "vitest";
import { assessFrame, createFrameGate, QUALITY_LIMITS, shortcomingsOf } from "./frame-gate";
import type { FrameQuality } from "./image-quality";
import type { CardQuad } from "./card-detect";

/**
 * A well-held card's measures.
 *
 * @param overrides
 * @returns
 */
function good(overrides: Partial<FrameQuality> = {}): FrameQuality {
    return {
        areaFraction: 0.6,
        symmetry: 0.95,
        aspect: 0.95,
        motion: 0.004,
        sharpness: 600,
        exposure: { mean: 110, clipped: 0.002 },
        ...overrides,
    };
}

const quad: CardQuad = {
    topLeft: { x: 0, y: 0 },
    topRight: { x: 100, y: 0 },
    bottomRight: { x: 100, y: 140 },
    bottomLeft: { x: 0, y: 140 },
};

/**
 * Worst shortcoming per frame, "ready" when none, "no-card" for null.
 *
 * @param frames
 * @param gate
 * @returns
 */
function run(frames: (FrameQuality | null)[], gate = createFrameGate()): string[] {
    return frames.map((quality) => {
        if (!quality) {
            gate.missed();
            return "no-card";
        }
        return gate.observe(quality, quad)[0] ?? "ready";
    });
}

describe("frame gate", () => {
    it("lets a well presented card through every frame", () => {
        expect(run([good(), good(), good()])).toEqual(["ready", "ready", "ready"]);
    });

    it("names what is wrong while the card is presented badly", () => {
        expect(run([good({ areaFraction: 0.1 })])).toEqual(["closer"]);
        expect(run([good({ symmetry: 0.5 })])).toEqual(["tilted"]);
        expect(run([good({ exposure: { mean: 110, clipped: 0.2 } })])).toEqual(["glare"]);
        expect(run([good({ exposure: { mean: 20, clipped: 0 } })])).toEqual(["dark"]);
        expect(run([good({ motion: 0.1 })])).toEqual(["moving"]);
    });

    it("treats the first sight of a card as still", () => {
        expect(run([good({ motion: Number.POSITIVE_INFINITY })])).toEqual(["ready"]);
    });

    it("refuses a frame much softer than the sharpest recent one", () => {
        expect(run([good({ sharpness: 900 }), good({ sharpness: 300 }), good({ sharpness: 850 })])).toEqual([
            "ready",
            "blurred",
            "ready",
        ]);
    });

    it("lets one exceptionally sharp frame stop mattering after a while", () => {
        const frames = [good({ sharpness: 3000 }), ...Array.from({ length: 12 }, () => good({ sharpness: 600 }))];
        const hints = run(frames);
        expect(hints[1]).toBe("blurred");
        expect(hints.at(-1)).toBe("ready");
    });

    it("refuses a card that is out of focus however it is held", () => {
        expect(run([good({ sharpness: 20 }), good({ sharpness: 20 })])).toEqual(["blurred", "blurred"]);
    });

    it("keeps the sharpness peak across a single detection blink", () => {
        expect(run([good({ sharpness: 900 }), null, good({ sharpness: 300 })])).toEqual([
            "ready",
            "no-card",
            "blurred",
        ]);
    });

    it("starts fresh once the card has really gone", () => {
        expect(run([good({ sharpness: 900 }), null, null, good({ sharpness: 300 })])).toEqual([
            "ready",
            "no-card",
            "no-card",
            "ready",
        ]);
    });

    it("starts fresh when a different card is put in its place", () => {
        expect(
            run([good({ sharpness: 900 }), good({ sharpness: 300, motion: 0.4 }), good({ sharpness: 300 })]),
        ).toEqual(["ready", "moving", "ready"]);
        expect(run([good({ sharpness: 900 }), good({ sharpness: 300 }), good({ sharpness: 300 })])).toEqual([
            "ready",
            "blurred",
            "blurred",
        ]);
    });

    it("forgets everything on reset", () => {
        const gate = createFrameGate();
        gate.observe(good({ sharpness: 900 }), quad);
        gate.reset();
        expect(gate.previousQuad).toBeNull();
        expect(gate.observe(good({ sharpness: 300 }), quad)).toEqual([]);
    });

    it("remembers where the card was so the next frame can measure movement", () => {
        const gate = createFrameGate();
        expect(gate.previousQuad).toBeNull();
        gate.observe(good(), quad);
        expect(gate.previousQuad).toBe(quad);
        gate.missed();
        expect(gate.previousQuad).toBeNull();
    });

    it("reports framing before light and light before stillness", () => {
        expect(shortcomingsOf(good({ areaFraction: 0.1, exposure: { mean: 20, clipped: 0.2 }, motion: 0.1 }))).toEqual([
            "closer",
            "glare",
            "dark",
            "moving",
        ]);
    });
});

describe("frame gate tuning", () => {
    const slow = good({ motion: 0.028 });

    it("refuses a card that moved 0.028 of its height, however long the frame took, by default", () => {
        const gate = createFrameGate();
        gate.judge(good(), quad, 1000);
        const verdict = gate.judge(slow, quad, 2000);
        expect(verdict.shortcomings).toEqual(["moving"]);
        expect(verdict.elapsed).toBe(1000);
        expect(verdict.checks.find((check) => check.measure === "motion")).toMatchObject({
            value: 0.028,
            limit: 0.012,
            bound: "max",
            failed: true,
        });
    });

    it("judges movement per reference interval once normalised by elapsed time", () => {
        const limits = { ...QUALITY_LIMITS, motionPerTime: true };
        const gate = createFrameGate(limits);
        gate.judge(good(), quad, 1000);
        const verdict = gate.judge(slow, quad, 2000);
        expect(verdict.shortcomings).toEqual([]);
        expect(verdict.rawMotion).toBe(0.028);
        expect(verdict.checks.find((check) => check.measure === "motion")?.value).toBeCloseTo(0.0056);
    });

    it("never judges a fast frame more strictly than measured", () => {
        const limits = { ...QUALITY_LIMITS, motionPerTime: true };
        expect(assessFrame(good({ motion: 0.01 }), 0, limits, 50).shortcomings).toEqual([]);
        expect(assessFrame(good({ motion: 0.02 }), 0, limits, 50).shortcomings).toEqual(["moving"]);
    });

    it("skips a switched-off check and judges sharpness in its place", () => {
        const limits = { ...QUALITY_LIMITS, moving: false };
        expect(assessFrame(good({ motion: 0.5, sharpness: 10 }), 0, limits).shortcomings).toEqual(["blurred"]);
        expect(assessFrame(good({ motion: 0.5 }), 0, { ...limits, blurred: false }).checks).toHaveLength(5);
    });

    it("uses a lower area floor and lets a switched-off area check pass any card", () => {
        expect(assessFrame(good({ areaFraction: 0.2 }), 0, { ...QUALITY_LIMITS, minArea: 0.15 }).shortcomings).toEqual(
            [],
        );
        expect(assessFrame(good({ areaFraction: 0.05 }), 0, { ...QUALITY_LIMITS, closer: false }).shortcomings).toEqual(
            [],
        );
    });
});
