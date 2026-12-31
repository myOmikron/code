import { beforeEach, describe, expect, it } from "vitest";
import {
    loadNavWidth,
    NAV_LABELLED,
    NAV_NARROW,
    NAV_WIDEST,
    saveNavWidth,
    settleNavWidth,
    showsLabels,
} from "src/workspace/nav-width";

describe("the width of the navigation bar", () => {
    const stored = new Map<string, string>();
    beforeEach(() => {
        stored.clear();
        Object.defineProperty(globalThis, "localStorage", {
            configurable: true,
            value: {
                getItem: (key: string) => stored.get(key) ?? null,
                setItem: (key: string, value: string) => stored.set(key, value),
            },
        });
    });

    it("starts labelled in a wide window", () => {
        expect(loadNavWidth(false)).toBe(NAV_LABELLED);
        expect(showsLabels(loadNavWidth(false))).toBe(true);
    });

    it("starts narrow, with icons only, in a cramped window", () => {
        expect(loadNavWidth(true)).toBe(NAV_NARROW);
        expect(showsLabels(loadNavWidth(true))).toBe(false);
    });

    it("remembers a width that was dragged", () => {
        saveNavWidth(200);
        expect(loadNavWidth(false)).toBe(200);
        expect(loadNavWidth(true)).toBe(200);
        expect(showsLabels(200)).toBe(true);
    });

    it("remembers a collapsed bar in a wide window", () => {
        saveNavWidth(NAV_NARROW);
        expect(loadNavWidth(false)).toBe(NAV_NARROW);
    });

    it("falls back to narrow where labels would not fit", () => {
        expect(settleNavWidth(90)).toBe(NAV_NARROW);
        expect(settleNavWidth(10)).toBe(NAV_NARROW);
    });

    it("never grows without bounds", () => {
        expect(settleNavWidth(5000)).toBe(NAV_WIDEST);
    });

    it("starts as on a new device after a broken value", () => {
        stored.set("mtg.workspace.nav-width", "wide");
        expect(loadNavWidth(false)).toBe(NAV_LABELLED);
        expect(loadNavWidth(true)).toBe(NAV_NARROW);
    });
});
