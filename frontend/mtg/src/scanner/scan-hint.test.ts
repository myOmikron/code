import { describe, expect, it } from "vitest";
import { complaintOf, createRecognitionWait, createScanHint } from "./scan-hint";
import { DEFAULT_SCANNER_TUNING } from "./scanner-tuning";
import type { Shortcoming } from "./frame-gate";

/**
 * What the screen shows after each frame, frames 250 ms apart.
 *
 * @param frames
 * @param step
 * @returns
 */
function screen(frames: (Shortcoming | null)[], step = 250): (Shortcoming | null)[] {
    const hint = createScanHint();
    return frames.map((shortcoming, frame) => hint.observe(shortcoming, frame * step));
}

describe("scan hint", () => {
    it("shows the first complaint at once", () => {
        expect(screen(["moving"])).toEqual(["moving"]);
    });

    it("does not strobe between two complaints that alternate", () => {
        expect(screen(["moving", "blurred", "moving", "blurred", "moving"])).toEqual([
            "moving",
            "moving",
            "moving",
            "moving",
            "moving",
        ]);
    });

    it("hands over to a different complaint that two frames agree on", () => {
        expect(screen(["moving", "tilted", "tilted", "tilted"])).toEqual(["moving", "moving", "tilted", "tilted"]);
    });

    it("keeps advice up long enough to be read after the frame goes clean", () => {
        expect(screen(["moving", null, null])).toEqual(["moving", "moving", "moving"]);
    });

    it("takes the advice down once it has had its time", () => {
        expect(screen(["moving", null, null, null, null, null, null])).toEqual([
            "moving",
            "moving",
            "moving",
            "moving",
            "moving",
            null,
            null,
        ]);
    });

    it("keeps a complaint that stays true up without re-showing it", () => {
        expect(screen(["moving", "moving", "moving", "moving", "moving", "moving", "moving"])).toEqual([
            "moving",
            "moving",
            "moving",
            "moving",
            "moving",
            "moving",
            "moving",
        ]);
    });

    it("forgets a half-built replacement when a clean frame arrives", () => {
        expect(screen(["moving", "tilted", null, "tilted"])).toEqual(["moving", "moving", "moving", "moving"]);
    });

    it("takes the advice down at once for a card that was booked", () => {
        const hint = createScanHint();
        expect(hint.observe("moving", 0)).toBe("moving");
        hint.clear();
        expect(hint.observe(null, 250)).toBeNull();
    });

    it("starts over after clearing rather than resuming the old dwell", () => {
        const hint = createScanHint();
        hint.observe("moving", 0);
        hint.clear();
        expect(hint.observe("tilted", 250)).toBe("tilted");
    });
});

describe("scan hint tuning", () => {
    it("takes the advice down after the tuned hold time", () => {
        const hint = createScanHint();
        const timing = { dwell: 300, confirmations: 2 };
        expect(hint.observe("moving", 0, timing)).toBe("moving");
        expect(hint.observe(null, 250, timing)).toBe("moving");
        expect(hint.observe(null, 300, timing)).toBeNull();
    });
});

describe("advice that waits for a struggling recognition", () => {
    const delay = DEFAULT_SCANNER_TUNING.display.hintDelayMs;

    /**
     * The complaint after each frame of a dark card that is never recognised, frames 500 ms apart
     *
     * @param frames whether each frame showed the card
     * @returns the complaint per frame
     */
    function dark(frames: boolean[]): (Shortcoming | null)[] {
        const wait = createRecognitionWait();
        return frames.map((card, frame) =>
            complaintOf([], card ? ["dark"] : [], wait.observe(card, false, frame * 500), delay),
        );
    }

    it("waits a few seconds by default", () => {
        expect(delay).toBe(3000);
    });

    it("keeps a hint back until the card has gone unrecognised for the delay", () => {
        expect(dark([true, true, true, true, true, true, true, true])).toEqual([
            null,
            null,
            null,
            null,
            null,
            null,
            "dark",
            "dark",
        ]);
    });

    it("raises a refusal at once", () => {
        expect(complaintOf(["closer"], ["dark"], 0, delay)).toBe("closer");
    });

    it("keeps waiting through a detection blink and starts over once the card is gone", () => {
        expect(dark([true, true, true, false, true, true, true])).toEqual([null, null, null, null, null, null, "dark"]);
        const wait = createRecognitionWait();
        wait.observe(true, false, 0);
        wait.observe(false, false, 1000);
        wait.observe(false, false, 2000);
        expect(wait.observe(true, false, 3000)).toBe(0);
    });

    it("starts over after a recognition and after a reset", () => {
        const wait = createRecognitionWait();
        wait.observe(true, false, 0);
        expect(wait.observe(true, false, 4000)).toBe(4000);
        expect(wait.observe(true, true, 4500)).toBe(0);
        expect(wait.observe(true, false, 5000)).toBe(0);
        wait.reset();
        expect(wait.observe(true, false, 9000)).toBe(0);
    });
});
