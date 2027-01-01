import { describe, expect, it, vi } from "vitest";
import type { Printing } from "src/utils/scryfall";
import { BLOCKS } from "src/workspace/blocks";
import { CardPreviewStore } from "src/workspace/card-preview";
import type { TouchedCard } from "src/workspace/card-preview";
import { WorkspaceStore } from "src/workspace/workspace-store";

const deck = (id: string) => ({ kind: "deck" as const, area: "own" as const, id });
const cards = (id: string) => ({ block: "deck-cards", subject: deck(id), params: {}, tail: "" });
const entry = (id: string, flipped = false): TouchedCard => ({
    from: "entry",
    subject: deck(id),
    uuid: `${id}-opt`,
    printing: "opt",
    flipped,
});
const hit: TouchedCard = { from: "printing", printing: { id: "opt" } as Printing, flipped: false };

/** @returns a Workspace with deck a active, and the card preview that follows it */
function start() {
    const store = new WorkspaceStore({ blocks: BLOCKS, saved: null, save: () => undefined, notify: () => undefined });
    store.open(cards("a"));
    const preview = new CardPreviewStore();
    const disconnect = preview.connect(store);
    return { store, preview, disconnect };
}

describe("the card the card preview shows", () => {
    it("is the one touched last, and only a change is told", () => {
        const { preview } = start();
        const listener = vi.fn();
        preview.subscribe(listener);
        preview.touch(entry("a"));
        const first = preview.getTouched();
        preview.touch(entry("a"));
        expect(preview.getTouched()).toBe(first);
        expect(listener).toHaveBeenCalledTimes(1);
        preview.touch(entry("a", true));
        preview.touch(hit);
        expect(preview.getTouched()).toBe(hit);
        expect(listener).toHaveBeenCalledTimes(3);
    });

    it("gives way to the commander once another deck becomes the active one", () => {
        const { store, preview } = start();
        for (const card of [entry("a"), hit]) {
            preview.touch(card);
            store.open(cards("b"));
            expect(preview.getTouched()).toBeNull();
            store.open(cards("a"));
        }
    });

    it("stays when its own deck becomes the active one, and when a collection does", () => {
        const { store, preview } = start();
        preview.touch(entry("b"));
        store.open(cards("b"));
        expect(preview.getTouched()).toEqual(entry("b"));
        store.open({ ...cards("c"), block: "collection-cards", subject: { ...deck("c"), kind: "collection" } });
        expect(preview.getTouched()).toEqual(entry("b"));
    });

    it("no longer follows the Workspace once disconnected", () => {
        const { store, preview, disconnect } = start();
        preview.touch(entry("a"));
        disconnect();
        store.open(cards("b"));
        expect(preview.getTouched()).toEqual(entry("a"));
    });
});
