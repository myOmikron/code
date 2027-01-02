import { beforeEach, describe, expect, it, vi } from "vitest";
import { BLOCKS } from "src/workspace/blocks";
import { phoneBlocks, sheetHeight } from "src/workspace/phone";
import { parseWorkspace } from "src/workspace/saved-workspace";
import type { SavedWorkspace } from "src/workspace/saved-workspace";
import { WorkspaceStore } from "src/workspace/workspace-store";

const cards = (id: string) => ({
    block: "deck-cards",
    subject: { kind: "deck" as const, area: "own" as const, id },
    params: {},
    tail: "",
});

let written: Array<SavedWorkspace>;

/**
 * A Workspace with the building blocks there are
 *
 * @param options what is stored and the window it runs in
 *
 * @returns its store
 */
function makeStore(options: Partial<ConstructorParameters<typeof WorkspaceStore>[0]> = {}) {
    return new WorkspaceStore({
        blocks: BLOCKS,
        saved: null,
        save: (next) => written.push(next),
        notify: () => undefined,
        ...options,
    });
}

/**
 * What the edges have on show
 *
 * @param store the Workspace
 *
 * @returns the building block in front of each, `null` for a collapsed one
 */
function shown(store: WorkspaceStore) {
    const { tabs, edges } = store.getState().arrangement;
    const front = (id: string | null) => (id === null ? null : tabs[id].block);
    return {
        left: front(edges.left.selected),
        right: front(edges.right.selected),
        bottom: front(edges.bottom.selected),
    };
}

/**
 * Stores a Workspace and reads it again
 *
 * @param store the Workspace
 *
 * @returns the store after a reload
 */
function reload(store: WorkspaceStore) {
    store.flush();
    return makeStore({ saved: parseWorkspace(JSON.stringify(written.at(-1)), BLOCKS) });
}

const COLLAPSED = { left: "explorer", right: null, bottom: null };
const OPEN = { left: "explorer", right: "card-preview", bottom: "statistics" };

beforeEach(() => {
    vi.useFakeTimers();
    written = [];
});

describe("the right and bottom edges", () => {
    it("open with the first deck, which stays the one worked in", () => {
        const store = makeStore();
        store.openBlock("card-search");
        store.openBlock("explorer");
        expect(shown(store)).toEqual(COLLAPSED);
        const id = store.open(cards("a"));
        expect(shown(store)).toEqual(OPEN);
        expect(store.getState().arrangement.focused).toBe(id);
    });

    it("open with the first collection as well, and with a link to a Tab that follows", () => {
        const byCollection = makeStore();
        byCollection.open({
            ...cards("c"),
            block: "collection-cards",
            subject: { ...cards("c").subject, kind: "collection" },
        });
        expect(shown(byCollection)).toEqual(OPEN);
        const byLink = makeStore();
        byLink.open(byLink.resolve("/decks/a/statistics")!);
        expect(shown(byLink)).toEqual(OPEN);
    });

    it("stay closed once closed, also after a reload", () => {
        const store = makeStore();
        store.open(cards("a"));
        store.collapse("right");
        store.collapse("bottom");
        store.open(cards("b"));
        expect(shown(store)).toEqual(COLLAPSED);
        const reloaded = reload(store);
        reloaded.open(cards("c"));
        expect(shown(reloaded)).toEqual(COLLAPSED);
    });

    it("still open with the first deck after a reload before it", () => {
        const store = makeStore();
        store.openBlock("explorer");
        const reloaded = reload(store);
        reloaded.open(cards("a"));
        expect(shown(reloaded)).toEqual(OPEN);
    });

    it("stay closed when a reset that would open them again is undone", () => {
        const store = makeStore();
        store.open(cards("a"));
        store.collapse("right");
        store.reset();
        store.undo();
        store.open(cards("b"));
        expect(shown(store)).toEqual({ ...OPEN, right: null });
    });

    it("stay open when a move from before they opened is undone", () => {
        const store = makeStore();
        store.move(store.getState().arrangement.edges.left.tabs[2], { side: "right" });
        store.collapse("right");
        store.open(cards("a"));
        store.undo();
        expect(shown(store)).toEqual(OPEN);
    });

    it("make room for the cards in a cramped window, where only the bottom one opens", () => {
        const store = makeStore({ cramped: () => true });
        store.open(cards("a"));
        expect(shown(store)).toEqual({ ...OPEN, right: null });
        store.collapse("bottom");
        store.open(cards("b"));
        expect(shown(store)).toEqual(COLLAPSED);
    });

    it("do not lie over home or a deck on a phone", () => {
        const store = makeStore({ phone: true, blocks: phoneBlocks(BLOCKS) });
        const openTabs = () => Object.values(store.getState().arrangement.tabs).map((tab) => tab.block);
        expect(openTabs()).toEqual(["home"]);
        store.openBlock("tags");
        store.collapse("bottom");
        store.open(cards("a"));
        expect(sheetHeight(store.getState().arrangement)).toBe("closed");
    });
});

describe("a card picked beside the default arrangement", () => {
    it("leaves the card preview in front of the card details, which lie in the same edge", () => {
        const store = makeStore();
        const id = store.open(cards("a"));
        const before = store.getState().arrangement;
        store.pick(id, { printing: "opt", name: "Opt", entry: "e1" });
        expect(shown(store).right).toBe("card-preview");
        expect(store.getState().arrangement).toEqual(before);
        expect(store.showsPick(id, "card-details")).toBe(false);
    });
});

describe("an arrangement saved by v0.79.0", () => {
    const edge = (tabs: Array<string>, selected: string | null) => ({ tabs, selected, recent: tabs[0], size: 300 });
    const tab = (id: string, subject: unknown = null) => ({
        id,
        block: id,
        subject,
        params: {},
        tail: "",
        preview: false,
    });
    const a = cards("a").subject;
    const left = ["deck-tree", "collections", "watch-lists", "tournaments", "card-search"];
    const raw = JSON.stringify({
        version: 1,
        arrangement: {
            tabs: Object.fromEntries(
                [...left, "home", "card-details", "deck-statistics"]
                    .map((id) => [id, tab(id)])
                    .concat([["deck-cards", tab("deck-cards", a)]]),
            ),
            edges: {
                left: edge(left, "deck-tree"),
                right: edge(["card-details"], null),
                bottom: edge(["deck-statistics"], "deck-statistics"),
            },
            middle: {
                kind: "split",
                id: "middle",
                weight: 100,
                children: [
                    { kind: "group", id: "main", weight: 100, tabs: ["home", "deck-cards"], selected: "deck-cards" },
                ],
            },
            recentGroup: "main",
            maximized: null,
            focused: "deck-cards",
        },
        actives: { deck: a, collection: null, last: "deck" },
        subjects: { "deck:own:a": { name: "Atraxa", role: "Owner" } },
        views: {},
    });
    const load = () => makeStore({ saved: parseWorkspace(raw, BLOCKS) });

    const blocks = (store: WorkspaceStore, side: "left" | "right") => {
        const { tabs, edges } = store.getState().arrangement;
        return edges[side].tabs.map((id) => tabs[id].block);
    };

    it("comes back as it was, with the Explorer for the three lists and the card preview in front on the right", () => {
        const store = load();
        expect(blocks(store, "left")).toEqual(["explorer", "tournaments", "card-search"]);
        expect(blocks(store, "right")).toEqual(["card-preview", "card-details"]);
        expect(shown(store)).toEqual({ ...COLLAPSED, right: "card-preview" });
        expect(store.getState().arrangement.focused).toBe("deck-cards");
    });

    it("gets the card preview only once, also where the reader closes it", () => {
        const store = load();
        store.close([store.getState().arrangement.edges.right.selected!]);
        store.collapse("right");
        const reloaded = reload(store);
        expect(blocks(reloaded, "right")).toEqual(["card-details"]);
        reloaded.open(cards("b"));
        expect(shown(reloaded)).toEqual(COLLAPSED);
    });

    it("keeps the left edge open where there is only room for one", () => {
        const store = makeStore({ saved: parseWorkspace(raw, BLOCKS), cramped: () => true });
        store.fit();
        expect(shown(store)).toEqual(COLLAPSED);
        store.toggle("right");
        expect(shown(store).right).toBe("card-preview");
    });

    it("waits for the first deck where the edges have not opened yet", () => {
        const saved = { ...parseWorkspace(raw, BLOCKS)!, edgesOpened: false };
        const store = makeStore({ saved });
        expect(shown(store).right).toBeNull();
        store.open(cards("b"));
        expect(shown(store).right).toBe("card-preview");
    });

    it("gets no card preview on a phone", () => {
        const store = makeStore({ saved: parseWorkspace(raw, BLOCKS), phone: true, blocks: phoneBlocks(BLOCKS) });
        expect(blocks(store, "right")).toEqual(["card-details"]);
    });

    it("gives way to the default arrangement once the layout is reset, whose edges open once", () => {
        const store = load();
        store.reset();
        expect(shown(store)).toEqual(COLLAPSED);
        store.open(cards("a"));
        expect(shown(store)).toEqual(OPEN);
        store.collapse("right");
        store.open(cards("b"));
        expect(shown(store)).toEqual({ ...OPEN, right: null });
    });
});
