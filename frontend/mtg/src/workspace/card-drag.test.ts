import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cardDrag } from "src/workspace/card-drag";
import type { HeldCard } from "src/workspace/card-drop";

const card = { from: "search", printing: { id: "bolt" } } as HeldCard;

describe("cardDrag", () => {
    beforeEach(() => void vi.useFakeTimers());
    afterEach(() => {
        cardDrag.end();
        vi.useRealTimers();
    });

    it("holds the card at once and tells about it only after the browser took its picture", () => {
        const told = vi.fn();
        const stop = cardDrag.subscribe(told);
        cardDrag.start(card);
        expect(cardDrag.held()).toBe(card);
        expect(told).not.toHaveBeenCalled();
        expect(cardDrag.shown()).toBeNull();
        vi.runAllTimers();
        expect(told).toHaveBeenCalledTimes(1);
        expect(cardDrag.shown()).toBe(card);
        stop();
    });

    it("lets go of the card, also of one nobody was told about yet", () => {
        const told = vi.fn();
        const stop = cardDrag.subscribe(told);
        cardDrag.start(card);
        cardDrag.end();
        vi.runAllTimers();
        expect(cardDrag.held()).toBeNull();
        expect(cardDrag.shown()).toBeNull();
        expect(told).not.toHaveBeenCalled();
        cardDrag.start(card);
        vi.runAllTimers();
        cardDrag.end();
        expect(cardDrag.shown()).toBeNull();
        expect(told).toHaveBeenCalledTimes(2);
        stop();
    });
});
