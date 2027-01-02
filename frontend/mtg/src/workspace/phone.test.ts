import { createMemoryHistory } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";
import { phoneBlocks, sheetHeight } from "src/workspace/phone";
import { WorkspaceStore } from "src/workspace/workspace-store";
import { connectUrl } from "src/workspace/workspace-url";

const deckBlock = (id: string, dock: "middle" | "right" | "bottom", binding: "bound" | "following") => ({
    id,
    order: 5,
    dock,
    subject: { kinds: ["deck" as const], areas: ["own" as const], binding, view: id },
});

const BLOCKS = [
    { id: "home", paths: ["/home"], order: 0, dock: "middle" as const, start: "middle" as const },
    { id: "tree", paths: ["/decks"], order: 1, dock: "left" as const, start: "left" as const },
    { id: "details", order: 2, dock: "right" as const, start: "right" as const },
    deckBlock("cards", "middle", "bound"),
    deckBlock("statistics", "bottom", "following"),
];

const cards = (id: string) => ({
    block: "cards",
    subject: { kind: "deck" as const, area: "own" as const, id },
    params: {},
    tail: "",
});

/** @returns once the history caught up with a layer closed by hand */
const settle = () => new Promise((done) => setTimeout(done, 20));

/**
 * A phone's Workspace connected to a history of its own
 *
 * @param url the URL it starts at
 *
 * @returns both sides and ways to look at them
 */
function start(url = "/home") {
    const store = new WorkspaceStore({
        blocks: phoneBlocks(BLOCKS),
        saved: null,
        save: () => undefined,
        notify: () => undefined,
        phone: true,
    });
    const history = createMemoryHistory({ initialEntries: [url] });
    const connection = connectUrl(store, history, () => false);
    const blockOf = (id: string | null) => (id === null ? null : store.getState().arrangement.tabs[id].block);
    /** @returns what fills the screen, what the sheet shows, and what lies over both */
    const shown = () => {
        const { arrangement, overlay } = store.getState();
        const [group] = arrangement.middle.children;
        return [
            group.kind === "group" ? blockOf(group.selected) : null,
            sheetHeight(arrangement) === "closed" ? null : blockOf(arrangement.edges.bottom.selected),
            overlay,
        ];
    };
    return { store, history, connection, shown, href: () => history.location.href };
}

describe("a phone's arrangement", () => {
    it("starts with home alone, and opens what lies right or at the bottom elsewhere in the sheet", () => {
        const { store, shown } = start();
        expect(Object.keys(store.getState().arrangement.tabs)).toHaveLength(1);
        store.open(cards("a"));
        store.openBlock("details");
        expect(shown()).toEqual(["cards", "details", null]);
        expect(sheetHeight(store.getState().arrangement)).toBe("half");
        store.toggleMaximized(store.getState().arrangement.focused!);
        expect(sheetHeight(store.getState().arrangement)).toBe("full");
    });

    it("folds the sheet away for a Tab asked for by itself, but not for one in the sheet", () => {
        const { store, shown } = start();
        store.openBlock("details");
        store.openBlock("tree", { alone: true });
        expect(shown()).toEqual(["tree", null, null]);
        store.openBlock("details", { alone: true });
        expect(shown()).toEqual(["tree", "details", null]);
    });
});

describe("going back on a phone", () => {
    it("closes the sheet first, then returns to the Tab before", () => {
        const { store, history, shown, href } = start();
        store.open(cards("a"));
        store.openBlock("statistics");
        expect(href()).toBe("/decks/a/statistics");
        history.back();
        expect(shown()).toEqual(["cards", null, null]);
        expect(href()).toBe("/decks/a/cards");
        history.back();
        expect(shown()).toEqual(["home", null, null]);
    });

    it("closes the switcher first, then the sheet under it", () => {
        const { store, history, shown } = start();
        store.open(cards("a"));
        store.openBlock("details");
        store.setOverlay("switcher");
        history.back();
        expect(shown()).toEqual(["cards", "details", null]);
        history.back();
        expect(shown()).toEqual(["cards", null, null]);
        history.back();
        expect(shown()).toEqual(["home", null, null]);
    });

    it("adds nothing to the history for working above and in the sheet in turn", () => {
        const { store, history, shown } = start();
        const deck = store.open(cards("a"));
        const details = store.openBlock("details");
        const { length } = history;
        store.focus(deck);
        store.focus(details);
        store.focus(deck);
        expect(history.length).toBe(length);
        history.back();
        expect(shown()).toEqual(["cards", null, null]);
    });

    it("leaves nothing behind of a sheet or switcher closed by hand", async () => {
        const { store, history, shown } = start();
        store.open(cards("a"));
        store.openBlock("details");
        store.setOverlay("switcher");
        store.setOverlay(null);
        store.collapse("bottom");
        await settle();
        expect(shown()).toEqual(["cards", null, null]);
        history.back();
        expect(shown()).toEqual(["home", null, null]);
    });

    it("returns from a Tab picked in the switcher to what was there before", async () => {
        const { store, history, shown } = start();
        const home = store.getState().arrangement.focused!;
        store.open(cards("a"));
        store.openBlock("details");
        store.setOverlay("switcher");
        store.setOverlay(null);
        store.focus(home, true);
        await settle();
        expect(shown()).toEqual(["home", null, null]);
        history.back();
        expect(shown()[0]).toBe("cards");
    });

    it("closes a sheet that stayed open over another Tab, and keeps both Tabs in order", () => {
        const { store, history, shown, href } = start();
        store.openBlock("tree");
        store.openBlock("details");
        store.open(cards("a"));
        expect(shown()).toEqual(["cards", "details", null]);
        history.back();
        expect(shown()).toEqual(["cards", null, null]);
        history.back();
        expect(shown()).toEqual(["tree", null, null]);
        expect(href()).toBe("/decks");
    });

    it("ends a view that fills the screen first", async () => {
        const { store, history, shown } = start();
        const deck = store.open(cards("a"));
        store.toggleMaximized(deck);
        await settle();
        history.back();
        expect(store.getState().arrangement.maximized).toBeNull();
        expect(shown()).toEqual(["cards", null, null]);
    });

    it("keeps what changed in the Tab above while the sheet was open", () => {
        const { store, history, href } = start();
        const deck = store.open(cards("a"));
        store.openBlock("details");
        store.navigate(deck, "?view=list");
        history.back();
        expect(href()).toBe("/decks/a/cards?view=list");
    });

    it("passes over Tabs closed since", () => {
        const { store, history, shown } = start();
        const deck = store.open(cards("a"));
        store.openBlock("tree");
        store.close([deck]);
        history.back();
        expect(shown()).toEqual(["home", null, null]);
    });
});

describe("links on a phone", () => {
    it("open the sheet over the Tab that is there", () => {
        const { history, shown } = start();
        history.push("/decks/a/cards");
        history.push("/decks/a/statistics");
        expect(shown()).toEqual(["cards", "statistics", null]);
        history.back();
        expect(shown()).toEqual(["cards", null, null]);
        history.back();
        expect(shown()).toEqual(["home", null, null]);
    });

    it("replace what the sheet shows without a step of their own", async () => {
        const { store, history, shown } = start();
        store.open(cards("a"));
        store.openBlock("details");
        history.push("/decks/a/statistics");
        await settle();
        expect(shown()).toEqual(["cards", "statistics", null]);
        history.back();
        expect(shown()).toEqual(["cards", null, null]);
    });

    it("show the sheet over home when a phone starts at one", () => {
        const { history, shown, href } = start("/decks/a/statistics");
        expect(shown()).toEqual(["home", "statistics", null]);
        history.back();
        expect(shown()).toEqual(["home", null, null]);
        expect(href()).toBe("/home");
    });

    it("lie over the Workspace as a Classic page, with the sheet as it was after it", async () => {
        const { store, history, connection, shown } = start();
        store.open(cards("a"));
        store.openBlock("details");
        history.push("/profile");
        expect(store.getState().cover).toBe("/profile");
        history.back();
        expect(store.getState().cover).toBeNull();
        expect(shown()).toEqual(["cards", "details", null]);
        connection.openClassic("/decks/a/cards");
        connection.uncover();
        expect(shown()).toEqual(["cards", "details", null]);
        history.back();
        expect(shown()).toEqual(["cards", null, null]);
    });

    it("close the switcher they were followed from", async () => {
        const { store, history, shown } = start();
        store.setOverlay("areas");
        history.push("/decks");
        expect(shown()).toEqual(["tree", null, null]);
        history.back();
        await settle();
        expect(shown()).toEqual(["home", null, null]);
    });
});

describe("closing and opening in one go", () => {
    it("takes the place of what closed, also where a page follows", async () => {
        const { store, history, shown } = start();
        store.setOverlay("search");
        store.setOverlay(null);
        store.open(cards("a"));
        await settle();
        expect(history.length).toBe(2);
        store.setOverlay("search");
        store.setOverlay(null);
        history.push("/profile");
        await settle();
        expect(store.getState().cover).toBe("/profile");
        history.back();
        await settle();
        expect(shown()).toEqual(["cards", null, null]);
        history.back();
        expect(shown()).toEqual(["home", null, null]);
    });
});

describe("a step inside the sheet", () => {
    it("is undone before the sheet closes", () => {
        const { store, history, connection, shown, href } = start();
        store.open(cards("a"));
        const statistics = store.openBlock("statistics");
        connection.navigate(statistics, "?pick=1", true);
        history.back();
        expect(href()).toBe("/decks/a/statistics");
        expect(shown()).toEqual(["cards", "statistics", null]);
        history.back();
        expect(shown()).toEqual(["cards", null, null]);
    });
});
