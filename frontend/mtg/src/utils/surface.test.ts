import { beforeEach, describe, expect, it, vi } from "vitest";

/** What the module offers */
type Surface = typeof import("src/utils/surface");

/** @returns the module as a freshly loaded window has it */
async function openWindow(): Promise<Surface> {
    vi.resetModules();
    return import("src/utils/surface");
}

let chooseSurface: Surface["chooseSurface"];
let currentSurface: Surface["currentSurface"];
let guardSurface: Surface["guardSurface"];
let subscribeSurface: Surface["subscribeSurface"];

beforeEach(async () => {
    const values = new Map<string, string>();
    vi.stubGlobal("localStorage", {
        getItem: (key: string) => values.get(key) ?? null,
        setItem: (key: string, value: string) => values.set(key, value),
    });
    ({ chooseSurface, currentSurface, guardSurface, subscribeSurface } = await openWindow());
});

describe("the surface of a device", () => {
    it("is the Classic layout until something else is chosen", async () => {
        expect(currentSurface()).toBe("classic");
        localStorage.setItem("mtg.surface", "holodeck");
        expect((await openWindow()).currentSurface()).toBe("classic");
    });

    it("switches at once and is remembered", () => {
        const heard = vi.fn();
        const stop = subscribeSurface(heard);
        chooseSurface("workspace");
        expect(heard).toHaveBeenCalledOnce();
        expect(currentSurface()).toBe("workspace");
        expect(localStorage.getItem("mtg.surface")).toBe("workspace");
        stop();
    });

    it("changes in this window only, others take it over when they load", async () => {
        const other = await openWindow();
        expect(other.currentSurface()).toBe("classic");
        chooseSurface("workspace");
        expect(other.currentSurface()).toBe("classic");
        expect((await openWindow()).currentSurface()).toBe("workspace");
    });

    it("can be chosen here after another window chose it", async () => {
        chooseSurface("workspace");
        const other = await openWindow();
        other.chooseSurface("classic");
        chooseSurface("classic");
        expect(currentSurface()).toBe("classic");
    });
});

describe("leaving a surface", () => {
    it("waits for the surface on show, which may refuse", () => {
        chooseSurface("workspace");
        const asked: Array<() => void> = [];
        const stop = guardSurface((leave) => void asked.push(leave));
        chooseSurface("classic");
        expect(currentSurface()).toBe("workspace");
        asked[0]();
        expect(currentSurface()).toBe("classic");
        stop();
    });

    it("asks nobody when the surface on show is chosen again", () => {
        chooseSurface("workspace");
        const guard = vi.fn();
        const stop = guardSurface(guard);
        chooseSurface("workspace");
        expect(guard).not.toHaveBeenCalled();
        stop();
    });

    it("asks only the surface on show, also when the one before lets go late", () => {
        chooseSurface("workspace");
        const before = vi.fn();
        const now = vi.fn();
        const stopBefore = guardSurface(before);
        const stopNow = guardSurface(now);
        stopBefore();
        chooseSurface("classic");
        expect(before).not.toHaveBeenCalled();
        expect(now).toHaveBeenCalledOnce();
        stopNow();
        chooseSurface("classic");
        expect(currentSurface()).toBe("classic");
    });
});
