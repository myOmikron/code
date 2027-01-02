import { createMemoryHistory } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";
import { WorkspaceStore } from "src/workspace/workspace-store";
import { connectUrl } from "src/workspace/workspace-url";

const deckBlock = (id: string, view: string, binding: "bound" | "following") => ({
    id,
    order: 5,
    dock: "middle" as const,
    subject: { kinds: ["deck" as const], areas: ["own" as const], binding, view },
});

const BLOCKS = [
    { id: "home", paths: ["/home"], order: 0, dock: "middle" as const, start: "middle" as const },
    { id: "tree", paths: ["/decks"], order: 1, dock: "left" as const, start: "left" as const, browses: true },
    { id: "details", order: 2, dock: "right" as const, start: "right" as const },
    {
        ...deckBlock("cards", "cards", "bound"),
        subject: { ...deckBlock("cards", "cards", "bound").subject, index: true },
    },
    {
        ...deckBlock("tags", "", "following"),
        subject: { ...deckBlock("tags", "", "following").subject, view: undefined },
    },
    {
        ...deckBlock("statistics", "statistics", "following"),
        subject: {
            ...deckBlock("statistics", "statistics", "following").subject,
            kinds: ["deck" as const, "collection" as const],
        },
    },
];

/**
 * A Workspace connected to a history of its own
 *
 * @param url the URL it starts at
 * @param entries what the history holds already
 *
 * @returns both sides and the connection
 */
function start(url = "/home", entries = [url]) {
    const store = new WorkspaceStore({ blocks: BLOCKS, saved: null, save: () => undefined, notify: () => undefined });
    const history = createMemoryHistory({ initialEntries: entries });
    const url_ = connectUrl(store, history, (block) => block === "tree");
    const active = () => {
        const { arrangement } = store.getState();
        return arrangement.tabs[arrangement.focused!];
    };
    const idOf = (block: string) =>
        Object.values(store.getState().arrangement.tabs).find((tab) => tab.block === block)!.id;
    return { store, history, connection: url_, active, idOf, href: () => history.location.href };
}

const cards = (id: string) => ({
    block: "cards",
    subject: { kind: "deck" as const, area: "own" as const, id },
    params: {},
    tail: "",
});

describe("the URL", () => {
    it("is that of the active Tab", () => {
        const { store, href, idOf } = start();
        store.open(cards("a"));
        expect(href()).toBe("/decks/a/cards");
        store.focus(idOf("home"));
        expect(href()).toBe("/home");
    });

    it("stays as it is for a Tab without one", () => {
        const { store, href, idOf } = start();
        store.focus(idOf("details"));
        expect(href()).toBe("/home");
    });

    it("stays with the deck of a Tab without one", () => {
        const { store, href } = start();
        store.open({ ...cards("a"), tail: "?q=elf" });
        store.openBlock("tags");
        expect(href()).toBe("/decks/a/cards?q=elf");
    });

    it("never names another deck than the one the Tab shows", () => {
        const { store, history, href, idOf, active } = start();
        store.open(cards("a"));
        const tags = store.openBlock("tags");
        store.bind(tags);
        store.open(cards("b"));
        store.focus(tags);
        expect(href()).toBe("/decks/a/cards");
        store.open(cards("b"));
        store.focus(idOf("details"));
        expect(href()).toBe("/");
        history.back();
        expect([active().block, href()]).toEqual(["cards", "/decks/b/cards"]);
        history.back();
        expect([active().block, href()]).toEqual(["tags", "/decks/a/cards"]);
        history.forward();
        history.forward();
        expect([active().block, href()]).toEqual(["details", "/"]);
    });

    it("of a Tab without one leads back to it after a Classic page", () => {
        const { store, history, connection, active, href, idOf } = start();
        store.open(cards("a"));
        store.focus(idOf("details"));
        history.push("/dating");
        connection.uncover();
        expect([active().block, href()]).toEqual(["details", "/"]);
        expect(store.getState().cover).toBeNull();
    });

    it("follows the filters of the active Tab without adding history", () => {
        const { store, history, href } = start();
        const id = store.open(cards("a"));
        const { length } = history;
        store.navigate(id, "?q=elf");
        expect(href()).toBe("/decks/a/cards?q=elf");
        expect(history.length).toBe(length);
    });

    it("of the bare origin becomes that of the active Tab", () => {
        const { href, store } = start("/");
        expect(href()).toBe("/home");
        expect(store.getState().cover).toBeNull();
    });
});

describe("opening a link", () => {
    it("opens its Tab at the start", () => {
        const { active, store } = start("/decks/a/cards?q=elf");
        expect(active()).toMatchObject({ block: "cards", tail: "?q=elf" });
        expect(store.getState().actives.deck?.id).toBe("a");
    });

    it("focuses the Tab that shows it already", () => {
        const { store, history, active, idOf } = start();
        const id = store.open(cards("a"));
        store.focus(idOf("home"));
        history.push("/decks/a/cards");
        expect(active().id).toBe(id);
        expect(Object.keys(store.getState().arrangement.tabs)).toHaveLength(4);
    });

    it("shows the statistics of a deck and of a collection in one Tab, and goes back between them", () => {
        const { store, history, active, href } = start("/decks/a/statistics");
        const { id } = active();
        store.open(cards("b"));
        history.push("/collections/c/statistics");
        expect([active().id, href()]).toEqual([id, "/collections/c/statistics"]);
        expect(store.subjectOf(id)).toMatchObject({ kind: "collection", id: "c" });
        history.back();
        history.back();
        expect([active().id, href()]).toEqual([id, "/decks/a/statistics"]);
        history.go(2);
        expect([active().id, href()]).toEqual([id, "/collections/c/statistics"]);
    });
});

describe("back and forward", () => {
    it("goes to the previously active Tab", () => {
        const { store, history, active, href } = start();
        store.open(cards("a"));
        store.open(cards("b"));
        history.back();
        expect(active().subject?.id).toBe("a");
        expect(href()).toBe("/decks/a/cards");
        history.back();
        expect(active().block).toBe("home");
        history.forward();
        expect(active().subject?.id).toBe("a");
    });

    it("skips closed Tabs instead of opening them again", () => {
        const { store, history, active } = start();
        const a = store.open(cards("a"));
        store.open(cards("b"));
        store.close([a]);
        history.back();
        expect(active().block).toBe("home");
        expect(store.getState().arrangement.tabs[a]).toBeUndefined();
    });

    it("passes over the Tab that was closed last", () => {
        const { store, history, active } = start();
        const a = store.open(cards("a"));
        const b = store.open(cards("b"));
        store.close([b]);
        expect(active().id).toBe(a);
        history.back();
        expect(active().block).toBe("home");
    });

    it("stays with the active Tab when only closed ones are left", () => {
        const { store, history, active, href } = start("/decks/a/cards");
        const a = active().id;
        store.open(cards("b"));
        store.close([a]);
        history.back();
        expect(active().subject?.id).toBe("b");
        expect(href()).toBe("/decks/b/cards");
    });

    it("does not stop at the tree a deck was opened from", () => {
        const { store, history, active, idOf } = start();
        store.focus(idOf("tree"));
        store.open(cards("a"));
        history.back();
        expect(active().block).toBe("home");
    });

    it("returns to the deck a following Tab showed", () => {
        const { store, history, href, idOf } = start("/decks/a/statistics");
        store.open(cards("b"));
        history.back();
        expect(store.getState().arrangement.focused).toBe(idOf("statistics"));
        expect(href()).toBe("/decks/a/statistics");
    });

    it("steps through the places inside a Tab that asked for it", () => {
        const { store, history, connection, href } = start();
        const id = store.open(cards("a"));
        connection.navigate(id, "?q=elf", true);
        connection.navigate(id, "?q=orc", true);
        history.back();
        expect(href()).toBe("/decks/a/cards?q=elf");
        expect(store.hrefOf(id)).toBe("/decks/a/cards?q=elf");
    });
});

describe("areas the Workspace does not have", () => {
    it("lie over it and leave it unchanged", () => {
        const { store, history, href } = start();
        store.open(cards("a"));
        const before = store.getState().arrangement;
        history.push("/scan/live");
        expect(store.getState().cover).toBe("/scan/live");
        expect(href()).toBe("/scan/live");
        history.back();
        expect(store.getState().cover).toBeNull();
        expect(store.getState().arrangement).toBe(before);
    });

    it("have a way back to the active Tab", () => {
        const { store, history, href, connection } = start("/scan");
        expect(store.getState().cover).toBe("/scan");
        connection.uncover();
        expect(store.getState().cover).toBeNull();
        expect(href()).toBe("/home");
        history.back();
        expect(store.getState().cover).toBe("/scan");
    });

    it("hand over to a Tab when a link leads into the Workspace", () => {
        const { store, history, active } = start("/scan");
        history.push("/decks/a/cards");
        expect(store.getState().cover).toBeNull();
        expect(active().block).toBe("cards");
    });

    it("cannot be told apart by their URL when the Classic page was asked for", () => {
        const { store, connection, history, href } = start();
        connection.openClassic("/decks/a/cards");
        expect(store.getState().cover).toBe("/decks/a/cards");
        history.replace("/decks/a/cards?view=list");
        expect(store.getState().cover).toBe("/decks/a/cards?view=list");
        history.push("/home");
        expect(store.getState().cover).toBeNull();
        expect(href()).toBe("/home");
        history.back();
        expect(store.getState().cover).toBe("/decks/a/cards?view=list");
    });

    it("stay where a page that was asked for redirects to another", () => {
        const { store, connection, history } = start();
        connection.openClassic("/decks/a");
        history.replace("/decks/a/cards");
        expect(store.getState().cover).toBe("/decks/a/cards");
        history.push("/home");
        expect(store.getState().cover).toBeNull();
    });

    it("report every step to the Classic router, and nothing else", () => {
        const { store, connection, history } = start();
        const seen: Array<string> = [];
        connection.coverHistory.subscribe(({ location }) => seen.push(location.href));
        store.open(cards("a"));
        history.push("/scan");
        history.push("/home");
        history.back();
        expect(seen).toEqual(["/scan", "/scan"]);
    });
});

describe("a session that ended", () => {
    it("leaves everything to the Classic layout until it is back", () => {
        const { store, connection, history, active } = start();
        store.open(cards("a"));
        connection.suspend(true);
        expect(store.getState().cover).toBe("/decks/a/cards");
        history.push("/auth/login?redirect=%2Fdecks%2Fa%2Fcards");
        expect(store.getState().cover).toContain("/auth/login");
        history.push("/decks/a/cards");
        expect(store.getState().cover).toBe("/decks/a/cards");
        connection.suspend(false);
        expect(store.getState().cover).toBeNull();
        expect(active().block).toBe("cards");
    });

    it("returns to the active Tab when the login lands on home, before and after the session is back", () => {
        for (const landsFirst of [true, false]) {
            const { store, connection, history, active, idOf, href } = start();
            store.open(cards("a"));
            store.close([idOf("home")]);
            connection.suspend(true);
            history.replace("/auth/login?redirect=%2Fdecks%2Fa%2Fcards");
            if (landsFirst) history.push("/home");
            connection.suspend(false);
            if (!landsFirst) {
                expect(store.getState().cover).toContain("/auth/login");
                history.push("/home");
            }
            expect(store.getState().cover).toBeNull();
            expect(active().block).toBe("cards");
            expect(href()).toBe("/decks/a/cards");
            expect(Object.values(store.getState().arrangement.tabs).map((tab) => tab.block)).not.toContain("home");
        }
    });

    it("takes home for home again afterwards", () => {
        const { store, connection, history, active } = start();
        store.open(cards("a"));
        connection.suspend(true);
        history.replace("/auth/login");
        connection.suspend(false);
        history.push("/home");
        history.push("/home");
        expect(active().block).toBe("home");
    });
});
