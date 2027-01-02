import { beforeEach, describe, expect, it, vi } from "vitest";
import { groupsOf } from "src/workspace/arrangement";
import { parseWorkspace } from "src/workspace/saved-workspace";
import type { SavedWorkspace } from "src/workspace/saved-workspace";
import { ARRIVAL, WorkspaceStore } from "src/workspace/workspace-store";
import type { Notice } from "src/workspace/workspace-store";

const BLOCKS = [
    { id: "home", paths: ["/home"], order: 0, dock: "middle" as const, start: "middle" as const },
    { id: "tree", paths: ["/decks"], order: 1, dock: "left" as const, start: "left" as const },
    { id: "list", paths: ["/watch-lists/$list"], order: 2, dock: "middle" as const },
    {
        id: "cards",
        order: 3,
        dock: "middle" as const,
        subject: { kinds: ["deck" as const], areas: ["own" as const], binding: "bound" as const, view: "cards" },
    },
    {
        id: "statistics",
        order: 4,
        dock: "bottom" as const,
        subject: {
            kinds: ["deck" as const, "collection" as const],
            areas: ["own" as const],
            binding: "following" as const,
            view: "statistics",
        },
    },
    {
        id: "add",
        order: 5,
        dock: "right" as const,
        subject: {
            kinds: ["deck" as const, "collection" as const],
            areas: ["own" as const],
            binding: "following" as const,
        },
    },
    {
        id: "goldfish",
        order: 6,
        dock: "middle" as const,
        parallel: true,
        subject: { kinds: ["deck" as const], areas: ["own" as const], binding: "following" as const, view: "goldfish" },
    },
    {
        id: "stacks",
        order: 7,
        dock: "middle" as const,
        subject: { kinds: ["collection" as const], areas: ["own" as const], binding: "bound" as const, view: "cards" },
        firstPage: (tail: string) => tail.replace("page=3", "page=1"),
    },
    { id: "explorer", paths: ["/boxes", "/wants"], order: 8, dock: "left" as const },
];

const deck = (id: string) => ({ kind: "deck" as const, area: "own" as const, id });
const cards = (id: string) => ({ block: "cards", subject: deck(id), params: {}, tail: "" });
const stacks = (id: string) => ({
    block: "stacks",
    subject: { kind: "collection" as const, area: "own" as const, id },
    params: {},
    tail: "",
});
const statistics = (id: string) => ({ block: "statistics", subject: deck(id), params: {}, tail: "" });

let written: Array<SavedWorkspace>;
let notices: Array<Notice>;

/**
 * A Workspace whose saves and notices are collected
 *
 * @param saved what was stored before
 *
 * @returns its store
 */
function makeStore(saved: SavedWorkspace | null = null) {
    let count = 0;
    return new WorkspaceStore({
        blocks: BLOCKS,
        saved,
        save: (next) => written.push(next),
        notify: (notice) => notices.push(notice),
        newId: () => `t${++count}${saved === null ? "" : "b"}`,
    });
}

const openTabs = (store: WorkspaceStore) => Object.values(store.getState().arrangement.tabs).map((tab) => tab.block);
const focused = (store: WorkspaceStore) => store.getState().arrangement.focused!;

beforeEach(() => {
    vi.useFakeTimers();
    written = [];
    notices = [];
});

describe("opening", () => {
    it("focuses the Tab that already shows it", () => {
        const store = makeStore();
        const first = store.open(cards("a"));
        store.open(cards("b"));
        expect(store.open(cards("a"))).toBe(first);
        expect(focused(store)).toBe(first);
        expect(openTabs(store).filter((block) => block === "cards")).toHaveLength(2);
    });

    it("tells places of one block apart by their parameters", () => {
        const store = makeStore();
        const place = (list: string) => ({ block: "list", subject: null, params: { list }, tail: "" });
        expect(store.open(place("1"))).not.toBe(store.open(place("2")));
    });

    it("reveals the Tab of a block that is bound to the active deck, but not one of another deck", () => {
        const store = makeStore();
        store.open(cards("a"));
        const bound = store.openBlock("statistics");
        store.bind(bound);
        store.open(cards("a"));
        expect(store.openBlock("statistics")).toBe(bound);
        store.open(cards("b"));
        const following = store.openBlock("statistics");
        expect(following).not.toBe(bound);
        store.open(cards("a"));
        expect(store.openBlock("statistics")).toBe(following);
    });

    it("docks a block where it belongs, or where it was asked for", () => {
        const store = makeStore();
        store.open(statistics("a"));
        expect(store.getState().arrangement.edges.bottom.selected).toBe(focused(store));
        store.open(cards("a"), { at: { side: "right" } });
        expect(store.getState().arrangement.edges.right.selected).toBe(focused(store));
    });

    it("replaces the preview, and keeps it on the second opening", () => {
        const store = makeStore();
        const first = store.open(cards("a"), { preview: true });
        const second = store.open(cards("b"), { preview: true });
        expect(store.getState().arrangement.tabs[first]).toBeUndefined();
        store.open(cards("b"));
        expect(store.getState().arrangement.tabs[second].preview).toBe(false);
        store.open(cards("c"), { preview: true });
        expect(store.getState().arrangement.tabs[second]).toBeDefined();
    });

    it("keeps the filters of an open Tab unless the link brings its own", () => {
        const store = makeStore();
        const id = store.open({ ...cards("a"), tail: "?q=elf" });
        store.open(cards("a"));
        expect(store.hrefOf(id)).toBe("/decks/a/cards?q=elf");
        store.open({ ...cards("a"), tail: "?q=orc" });
        expect(store.hrefOf(id)).toBe("/decks/a/cards?q=orc");
    });
});

describe("a block with several paths", () => {
    it("has one Tab for all of them, with the URL that opened it last", () => {
        const store = makeStore();
        const id = store.open(store.resolve("/boxes?x=1")!);
        expect(store.hrefOf(id)).toBe("/boxes?x=1");
        expect(store.open(store.resolve("/wants")!)).toBe(id);
        expect(store.hrefOf(id)).toBe("/wants");
        store.openBlock("home");
        expect(store.openBlock("explorer")).toBe(id);
        expect(store.hrefOf(id)).toBe("/wants");
    });

    it("tells the Tab each time a path leads to it, but not when it is opened by itself", () => {
        const store = makeStore();
        const id = store.openBlock("explorer");
        expect(store.view(id, ARRIVAL)).toBeUndefined();
        store.open(store.resolve("/wants")!);
        const first = store.view(id, ARRIVAL);
        expect(first).toEqual({ path: "/wants" });
        const heard = vi.fn();
        store.subscribe(heard);
        store.open(store.resolve("/wants")!);
        expect(store.view(id, ARRIVAL)).not.toBe(first);
        expect(heard).toHaveBeenCalled();
    });

    it("comes back with its path after a reload and when going back to it", () => {
        const store = makeStore();
        const id = store.open(store.resolve("/wants")!);
        store.flush();
        const reloaded = makeStore(parseWorkspace(JSON.stringify(written.at(-1)), BLOCKS));
        expect(reloaded.hrefOf(id)).toBe("/wants");
        store.setView(id, ARRIVAL, null);
        store.restore(id, "/boxes");
        expect(store.hrefOf(id)).toBe("/boxes");
        expect(store.view(id, ARRIVAL)).toBeNull();
    });
});

describe("the Active deck", () => {
    it("is the deck of the last focused Tab that belongs to one", () => {
        const store = makeStore();
        const a = store.open(cards("a"));
        store.open(cards("b"));
        expect(store.getState().actives.deck).toEqual(deck("b"));
        store.focus(a);
        expect(store.getState().actives.deck).toEqual(deck("a"));
        store.open({ block: "home", subject: null, params: {}, tail: "" });
        expect(store.getState().actives.deck).toEqual(deck("a"));
    });

    it("is what a following Tab shows, wherever it lies", () => {
        const store = makeStore();
        store.open(cards("a"));
        const following = store.open(statistics("a"));
        store.open(cards("b"));
        expect(store.hrefOf(following)).toBe("/decks/b/statistics");
        expect(store.open(statistics("b"))).toBe(following);
    });

    it("changes with a link to a following Tab", () => {
        const store = makeStore();
        store.open(cards("a"));
        const following = store.open(statistics("a"));
        expect(store.open(statistics("c"))).toBe(following);
        expect(store.getState().actives.deck).toEqual(deck("c"));
    });

    it("leaves a bound Tab where it is, until it follows again", () => {
        const store = makeStore();
        store.open(cards("a"));
        const id = store.open(statistics("a"));
        store.bind(id);
        store.open(cards("b"));
        expect(store.hrefOf(id)).toBe("/decks/a/statistics");
        store.follow(id);
        expect(store.hrefOf(id)).toBe("/decks/b/statistics");
    });

    it("yields to a collection and comes back in a Tab for both kinds", () => {
        const store = makeStore();
        const [showing, adding] = [store.openBlock("statistics"), store.openBlock("add")];
        expect([store.hrefOf(showing), store.subjectOf(adding)]).toEqual([null, null]);
        const a = store.open(cards("a"));
        expect([store.hrefOf(showing), store.subjectOf(adding)]).toEqual(["/decks/a/statistics", deck("a")]);
        store.open(stacks("c"));
        expect(store.hrefOf(showing)).toBe("/collections/c/statistics");
        expect(store.subjectOf(adding)).toEqual(stacks("c").subject);
        store.focus(a);
        expect([store.hrefOf(showing), store.subjectOf(adding)]).toEqual(["/decks/a/statistics", deck("a")]);
    });

    it("leaves a Tab for both kinds with the collection it is bound to, next to one that follows", () => {
        const store = makeStore();
        store.open(cards("a"));
        store.open(stacks("c"));
        const bound = store.openBlock("statistics");
        store.bind(bound);
        store.open(cards("a"));
        const following = store.openBlock("statistics");
        expect(store.hrefOf(bound)).toBe("/collections/c/statistics");
        expect(store.hrefOf(following)).toBe("/decks/a/statistics");
        store.follow(bound);
        expect(store.hrefOf(bound)).toBe("/decks/a/statistics");
    });

    it("goes back to the deck in a Tab for both kinds once the collection is gone", () => {
        const store = makeStore();
        store.open(cards("a"));
        store.open(stacks("c"));
        const id = store.openBlock("statistics");
        store.dropSubjects([stacks("c").subject]);
        expect(store.hrefOf(id)).toBe("/decks/a/statistics");
    });
});

describe("a following Tab with something running in it", () => {
    const running = () => {
        const store = makeStore();
        store.open(cards("a"));
        const id = store.open(statistics("a"));
        store.startRun(id);
        return { store, id };
    };

    it("stays with its deck when the Active deck changes, until it is done", () => {
        const { store, id } = running();
        store.open(cards("b"));
        expect(store.hrefOf(id)).toBe("/decks/a/statistics");
        expect(store.keepsSubject(id)).toBe(true);
        expect(store.getState().actives.deck).toEqual(deck("b"));
        store.endRun(id);
        expect(store.hrefOf(id)).toBe("/decks/b/statistics");
        expect(store.keepsSubject(id)).toBe(false);
    });

    it("stays with its deck when a collection becomes active, until it is done", () => {
        const { store, id } = running();
        store.open(stacks("c"));
        expect(store.hrefOf(id)).toBe("/decks/a/statistics");
        store.endRun(id);
        expect(store.hrefOf(id)).toBe("/collections/c/statistics");
    });

    it("goes on following while nothing changes", () => {
        const { store, id } = running();
        store.open({ block: "home", subject: null, params: {}, tail: "" });
        expect(store.follows(id)).toBe(true);
        store.endRun(id);
        store.open(cards("b"));
        expect(store.hrefOf(id)).toBe("/decks/b/statistics");
    });

    it("stays bound afterwards where the user bound it", () => {
        const { store, id } = running();
        store.bind(id);
        store.open(cards("b"));
        store.endRun(id);
        expect(store.hrefOf(id)).toBe("/decks/a/statistics");
    });

    it("does not make room for a link to another deck, that one gets a Tab of its own", () => {
        const { store, id } = running();
        expect(store.open(statistics("a"))).toBe(id);
        const other = store.open(statistics("b"));
        expect(other).not.toBe(id);
        expect(store.hrefOf(id)).toBe("/decks/a/statistics");
        expect(store.hrefOf(other)).toBe("/decks/b/statistics");
    });

    it("stays when going back to a point where it showed another deck", () => {
        const { store, id } = running();
        store.restore(id, "/decks/b/statistics");
        expect(store.hrefOf(id)).toBe("/decks/a/statistics");
        expect(focused(store)).toBe(id);
    });

    it("stays over a reload, also before it was shown again", () => {
        const { store, id } = running();
        store.flush();
        const again = makeStore(written.at(-1));
        again.open(cards("b"));
        expect(again.hrefOf(id)).toBe("/decks/a/statistics");
    });

    it("follows at once when the user asks for it, and then holds on again", () => {
        const { store, id } = running();
        const b = store.open(cards("b"));
        store.follow(id);
        expect(store.hrefOf(id)).toBe("/decks/b/statistics");
        store.open(cards("a"));
        expect(store.hrefOf(id)).toBe("/decks/b/statistics");
        store.focus(b);
        expect(store.keepsSubject(id)).toBe(true);
    });
});

describe("opening a block at a place", () => {
    const sides = (store: WorkspaceStore) => store.getState().arrangement.edges;

    it("moves the Tab that is already open there and shows it", () => {
        const store = makeStore();
        store.open(cards("a"));
        const id = store.openBlock("statistics");
        store.collapse("bottom");
        expect(store.openBlock("statistics", { at: { side: "right" } })).toBe(id);
        expect(sides(store).right.selected).toBe(id);
        expect(sides(store).bottom.tabs).not.toContain(id);
        expect(focused(store)).toBe(id);
    });

    it("focuses the Tab where it is without a place", () => {
        const store = makeStore();
        store.open(cards("a"));
        const id = store.openBlock("statistics", { at: { side: "right" } });
        expect(store.openBlock("statistics")).toBe(id);
        expect(sides(store).right.selected).toBe(id);
    });

    it("can be undone, which puts the Tab back", () => {
        const store = makeStore();
        store.open(cards("a"));
        const id = store.openBlock("statistics");
        store.openBlock("statistics", { at: { side: "right" } });
        store.undo();
        expect(sides(store).bottom.selected).toBe(id);
        expect(sides(store).right.tabs).not.toContain(id);
    });

    it("leaves the edge the Tab came from as it was once that is undone", () => {
        const store = makeStore();
        const a = store.open(cards("a"));
        const statistics = store.openBlock("statistics");
        store.collapse("bottom");
        const middle = store.containerOf(a)!;
        store.openBlock("statistics", { at: middle });
        store.undo();
        expect(sides(store).bottom).toMatchObject({ tabs: [statistics], selected: null });
        expect(focused(store)).toBe(a);

        const add = store.openBlock("add", { at: { side: "bottom" } });
        store.openBlock("statistics", { at: middle });
        store.undo();
        expect(sides(store).bottom).toMatchObject({ tabs: [statistics, add], selected: add });
        expect(focused(store)).toBe(add);
    });

    it("leaves nothing to undo where the Tab lies there already", () => {
        const store = makeStore();
        store.open(cards("a"));
        store.openBlock("statistics");
        store.openBlock("statistics", { at: { side: "bottom" } });
        expect(store.getState().canUndo).toBe(false);
    });

    it("shows the Tab that lies there already rather than fetching another one", () => {
        const store = makeStore();
        store.open(cards("a"));
        const first = store.openBlock("statistics");
        const second = store.duplicate(first)!;
        store.move(second, { side: "right" });
        store.focus(first);
        expect(store.openBlock("statistics", { at: { side: "right" } })).toBe(second);
        expect(sides(store).bottom.tabs).toContain(first);
    });

    it("leaves a running game where it is and opens another one there", () => {
        const store = makeStore();
        store.open(cards("a"));
        const running = store.openBlock("goldfish");
        store.startRun(running);
        const before = store.containerOf(running);
        const other = store.openBlock("goldfish", { at: { side: "right" } });
        expect(other).not.toBe(running);
        expect(store.containerOf(running)).toEqual(before);
        expect(sides(store).right.selected).toBe(other);
    });
});

describe("opening a block for a deck or collection of the menus", () => {
    const own = { kind: "collection" as const, area: "own" as const, id: "c" };

    it("makes the one that was not active last active, and the Tab follows it", () => {
        const store = makeStore();
        store.open(stacks("c"));
        store.open(cards("a"));
        const id = store.openBlock("statistics", { about: own });
        expect(store.subjectOf(id)).toEqual(own);
        expect(store.getState().actives).toEqual({ deck: deck("a"), collection: own, last: "collection" });
        store.open(cards("a"));
        expect(store.subjectOf(id)).toEqual(deck("a"));
    });

    it("switches the Tab that is open and brings it where it was asked for", () => {
        const store = makeStore();
        store.open(stacks("c"));
        store.open(cards("a"));
        const id = store.openBlock("statistics");
        expect(store.openBlock("statistics", { about: own, at: { side: "right" } })).toBe(id);
        expect(store.subjectOf(id)).toEqual(own);
        expect(store.getState().arrangement.edges.right.selected).toBe(id);
    });

    it("leaves a Tab that is held by its deck alone and opens another one", () => {
        const store = makeStore();
        store.open(stacks("c"));
        store.open(cards("a"));
        const held = store.openBlock("statistics");
        store.startRun(held);
        expect(store.openBlock("statistics")).toBe(held);
        const other = store.openBlock("statistics", { about: own });
        expect(other).not.toBe(held);
        expect([held, other].map((id) => store.subjectOf(id))).toEqual([deck("a"), own]);
    });

    it("prefers a Tab that follows to one that is bound to it", () => {
        const store = makeStore();
        store.open(stacks("c"));
        const bound = store.openBlock("statistics");
        store.bind(bound);
        store.open(cards("a"));
        expect(store.openBlock("statistics", { about: own })).toBe(bound);
        store.open(cards("a"));
        const following = store.openBlock("statistics");
        expect(following).not.toBe(bound);
        expect(store.openBlock("statistics", { about: own })).toBe(following);
    });

    it("opens the cards of the one it names", () => {
        const store = makeStore();
        store.open(stacks("c"));
        const first = store.open(cards("a"));
        store.focus(store.open(stacks("c")));
        expect(store.openBlock("cards", { about: deck("a") })).toBe(first);
        expect(store.getState().actives.last).toBe("deck");
    });
});

describe("a block that runs once per Tab", () => {
    const place = { block: "goldfish", subject: null, params: {}, tail: "" };
    const numbers = (store: WorkspaceStore, ids: Array<string>) =>
        ids.map((id) => store.getState().arrangement.tabs[id].number);

    it("opens another Tab from the menus while something runs in the first, and then the idle one", () => {
        const store = makeStore();
        store.open(cards("a"));
        const first = store.openBlock("goldfish");
        expect(store.openBlock("goldfish")).toBe(first);
        store.startRun(first);
        const second = store.openBlock("goldfish");
        expect(second).not.toBe(first);
        store.focus(first);
        expect(store.openBlock("goldfish")).toBe(second);
        store.endRun(first);
        store.startRun(second);
        expect(store.openBlock("goldfish")).toBe(first);
    });

    it("focuses the running one for a link", () => {
        const store = makeStore();
        store.open(cards("a"));
        const id = store.openBlock("goldfish");
        store.startRun(id);
        expect(store.open({ ...place, subject: deck("a") })).toBe(id);
    });

    it("leaves other blocks with something running as they are", () => {
        const store = makeStore();
        store.open(cards("a"));
        const id = store.openBlock("statistics");
        store.startRun(id);
        expect(store.openBlock("statistics")).toBe(id);
        expect(numbers(store, [id])).toEqual([undefined]);
    });

    it("numbers what runs for one deck, and keeps the numbers until it ends", () => {
        const store = makeStore();
        store.open(cards("a"));
        const ids = [1, 2, 3].map(() => {
            const id = store.openBlock("goldfish");
            store.startRun(id);
            return id;
        });
        expect(numbers(store, ids)).toEqual([1, 2, 3]);
        store.endRun(ids[1]);
        expect(numbers(store, ids)).toEqual([1, undefined, 3]);
        store.startRun(ids[1]);
        expect(numbers(store, ids)).toEqual([1, 2, 3]);
        store.close([ids[0]]);
        expect(numbers(store, ids.slice(1))).toEqual([2, 3]);

        store.open(cards("b"));
        const other = store.openBlock("goldfish");
        store.startRun(other);
        expect(numbers(store, [other])).toEqual([1]);
        store.flush();
        expect(numbers(makeStore(written.at(-1)), [other, ids[2]])).toEqual([1, 3]);
    });
});

describe("a deeper path of a following Tab", () => {
    it("is left behind with the deck it belongs to, the search is kept", () => {
        const store = makeStore();
        store.open(cards("a"));
        const id = store.open({ ...statistics("a"), tail: "/point?view=list" });
        store.open(cards("b"));
        expect(store.hrefOf(id)).toBe("/decks/b/statistics?view=list");
    });

    it("comes along with a link and with going back", () => {
        const store = makeStore();
        const id = store.open({ ...statistics("a"), tail: "/one" });
        store.open({ ...statistics("b"), tail: "/two" });
        expect(store.hrefOf(id)).toBe("/decks/b/statistics/two");
        store.restore(id, "/decks/a/statistics/one");
        expect(store.hrefOf(id)).toBe("/decks/a/statistics/one");
    });

    it("is left behind when a bound Tab follows another deck again", () => {
        const store = makeStore();
        const id = store.open({ ...statistics("a"), tail: "/one" });
        store.bind(id);
        store.open(cards("b"));
        store.follow(id);
        expect(store.hrefOf(id)).toBe("/decks/b/statistics");
    });
});

describe("the view of a Tab", () => {
    it("is copied to a duplicate and changes on its own from there", () => {
        const store = makeStore();
        const id = store.open(cards("a"));
        store.setView(id, "scroll", 300);
        store.navigate(id, "?q=elf");
        const copy = store.duplicate(id)!;
        expect(store.view(copy, "scroll")).toBe(300);
        store.setView(copy, "scroll", 10);
        store.navigate(copy, "?q=orc");
        expect(store.view(id, "scroll")).toBe(300);
        expect(store.hrefOf(id)).toBe("/decks/a/cards?q=elf");
        expect(store.hrefOf(copy)).toBe("/decks/a/cards?q=orc");
    });

    it("comes back when closing is undone", () => {
        const store = makeStore();
        const id = store.open(cards("a"));
        store.setView(id, "scroll", 300);
        store.close([id]);
        store.open(cards("b"));
        store.undo();
        expect(store.view(id, "scroll")).toBe(300);
        expect(openTabs(store).filter((block) => block === "cards")).toHaveLength(2);
    });
});

describe("undo", () => {
    it("takes back closing and moving, latest first", () => {
        const store = makeStore();
        const id = store.open(cards("a"));
        expect(store.getState().canUndo).toBe(false);
        store.move(id, { side: "bottom" });
        store.close([id]);
        store.undo();
        expect(store.getState().arrangement.edges.bottom.tabs).toEqual([id]);
        store.undo();
        expect(groupsOf(store.getState().arrangement)[0].tabs).toContain(id);
        expect(store.getState().canUndo).toBe(false);
    });

    it("takes back a reset without the starting Tabs it opened", () => {
        const store = makeStore();
        store.open(cards("a"));
        const before = store.getState().arrangement;
        store.reset();
        store.undo();
        expect(store.getState().arrangement).toEqual(before);
    });

    it("keeps what was opened after a reset, and starting Tabs that were worked with", () => {
        const store = makeStore();
        store.open(cards("a"));
        store.reset();
        store.navigate(focused(store), "?q=x");
        store.open(cards("b"));
        store.undo();
        const blocks = openTabs(store);
        expect(blocks.filter((block) => block === "cards")).toHaveLength(2);
        expect(blocks.filter((block) => block === "home")).toHaveLength(2);
        expect(blocks.filter((block) => block === "tree")).toHaveLength(1);
    });

    it("keeps a starting Tab with unsaved input", () => {
        const store = makeStore();
        store.reset();
        store.setUnsaved(focused(store), "name", true);
        store.undo();
        expect(openTabs(store).filter((block) => block === "home")).toHaveLength(2);
    });

    it("has at most one preview, and keeps the one that comes back", () => {
        const store = makeStore();
        const first = store.open(cards("a"), { preview: true });
        store.close([first]);
        const second = store.open(cards("b"), { preview: true });
        store.undo();
        const { tabs } = store.getState().arrangement;
        expect([tabs[first].preview, tabs[second].preview]).toEqual([false, true]);
    });

    it("takes back resetting the layout", () => {
        const store = makeStore();
        const id = store.open(cards("a"));
        store.reset();
        expect(openTabs(store).sort()).toEqual(["home", "tree"]);
        store.undo();
        expect(openTabs(store)).toContain("cards");
        expect(store.hrefOf(id)).toBe("/decks/a/cards");
    });
});

describe("unsaved input", () => {
    it("asks before closing and closes on the answer", () => {
        const store = makeStore();
        const id = store.open(cards("a"));
        store.setUnsaved(id, "form", true);
        store.close([id]);
        expect(store.getState().asking).toEqual([id]);
        store.answer(false);
        expect(store.getState().asking).toBeNull();
        expect(openTabs(store)).toContain("cards");
        store.close([id]);
        store.answer(true);
        expect(openTabs(store)).not.toContain("cards");
    });

    it("closes right away once everything is saved", () => {
        const store = makeStore();
        const id = store.open(cards("a"));
        store.setUnsaved(id, "one", true);
        store.setUnsaved(id, "two", true);
        store.setUnsaved(id, "one", false);
        store.close([id]);
        expect(store.getState().asking).toEqual([id]);
        store.answer(false);
        store.setUnsaved(id, "two", false);
        store.close([id]);
        expect(store.getState().asking).toBeNull();
    });

    it("keeps a preview, so the next one cannot replace it", () => {
        const store = makeStore();
        const id = store.open(cards("a"), { preview: true });
        store.setUnsaved(id, "form", true);
        store.open(cards("b"), { preview: true });
        expect(store.getState().arrangement.tabs[id]).toBeDefined();
    });

    it("asks before a reset", () => {
        const store = makeStore();
        const id = store.open(cards("a"));
        store.setUnsaved(id, "form", true);
        store.reset();
        expect(store.getState().asking).toEqual([id]);
        store.answer(true);
        expect(openTabs(store)).not.toContain("cards");
    });
});

describe("leaving the Workspace", () => {
    it("asks first while there is unsaved input", () => {
        const store = makeStore();
        const leave = vi.fn();
        store.setUnsaved(focused(store), "form", true);
        store.leave(leave);
        expect(leave).not.toHaveBeenCalled();
        expect(store.getState().asking).toEqual([focused(store)]);
        store.answer(true);
        expect(leave).toHaveBeenCalledOnce();
    });

    it("goes right away otherwise", () => {
        const leave = vi.fn();
        makeStore().leave(leave);
        expect(leave).toHaveBeenCalledOnce();
    });
});

describe("things that are gone", () => {
    it("says nothing when the reader deleted it just now", () => {
        const store = makeStore();
        store.open(cards("a"));
        store.dropSubjects([deck("a")], true);
        expect(openTabs(store)).not.toContain("cards");
        expect(notices).toEqual([]);
    });

    it("drops the Tabs of a deck with a notice that names it", () => {
        const store = makeStore();
        store.open(cards("a"));
        store.describe(deck("a"), { name: "Atraxa" });
        store.open(statistics("a"));
        store.dropSubjects([deck("a")]);
        expect(openTabs(store)).not.toContain("cards");
        expect(openTabs(store)).toContain("statistics");
        expect(store.getState().actives.deck).toBeNull();
        expect(notices).toEqual([{ kind: "dropped", names: ["Atraxa"] }]);
    });

    it("does not bring them back by undo", () => {
        const store = makeStore();
        const id = store.open(cards("a"));
        store.move(id, { side: "right" });
        store.close([id]);
        store.dropSubjects([deck("a")]);
        store.undo();
        expect(openTabs(store)).not.toContain("cards");
    });

    it("stays silent when no Tab was open", () => {
        const store = makeStore();
        store.dropSubjects([deck("a")]);
        expect(notices).toEqual([]);
    });
});

describe("saving", () => {
    it("writes the arrangement a moment after a change and restores it", () => {
        const store = makeStore();
        const id = store.open(cards("a"));
        store.describe(deck("a"), { name: "Atraxa" });
        store.setView(id, "scroll", 300, true);
        expect(written).toHaveLength(0);
        vi.runAllTimers();
        expect(written).toHaveLength(1);
        const again = makeStore(JSON.parse(JSON.stringify(written[0])));
        expect(again.getState().arrangement).toEqual(store.getState().arrangement);
        expect(again.getState().actives.deck).toEqual(deck("a"));
        expect(again.getState().subjects["deck:own:a"].name).toBe("Atraxa");
        expect(again.view(id, "scroll")).toBe(300);
    });

    it("forgets the views and decks of closed Tabs", () => {
        const store = makeStore();
        const id = store.open(cards("a"));
        store.describe(deck("a"), { name: "Atraxa" });
        store.setView(id, "scroll", 300);
        store.open(cards("b"));
        store.close([id]);
        store.flush();
        expect(written.at(-1)!.views).toEqual({});
        expect(written.at(-1)!.subjects).toEqual({});
    });

    it("does not write without a change, so another window's arrangement stays", () => {
        const store = makeStore();
        store.flush();
        vi.runAllTimers();
        expect(written).toHaveLength(0);
    });
});

describe("the picked card", () => {
    const add = { block: "add", subject: null, params: {}, tail: "" };
    const card = (name: string) => ({ printing: name, name, entry: null });
    const picked = (store: WorkspaceStore, id: string) => store.pickedFor(id)?.name;

    it("is the one of the active deck's Tab for a following Tab", () => {
        const store = makeStore();
        const details = store.open(add);
        const a = store.open(cards("a"));
        store.pick(a, card("Sol Ring"));
        const b = store.open(cards("b"));
        expect(picked(store, details)).toBeUndefined();
        store.pick(b, card("Opt"));
        expect(picked(store, details)).toBe("Opt");
        store.focus(a);
        expect(picked(store, details)).toBe("Sol Ring");
    });

    it("stays while the Tab that shows it is worked in", () => {
        const store = makeStore();
        const details = store.open(add);
        const first = store.open(cards("a"));
        store.pick(first, card("Sol Ring"));
        const second = store.duplicate(first)!;
        store.focus(second);
        store.pick(second, card("Opt"));
        store.focus(first);
        store.focus(details);
        expect(picked(store, details)).toBe("Sol Ring");
        expect(picked(store, details)).toBe("Sol Ring");
    });

    it("is the one of its own deck for a bound Tab", () => {
        const store = makeStore();
        const details = store.open(add);
        store.pick(store.open(cards("a")), card("Sol Ring"));
        store.bind(details);
        store.pick(store.open(cards("b")), card("Opt"));
        expect(picked(store, details)).toBe("Sol Ring");
    });

    it("may come from a Tab without a deck", () => {
        const store = makeStore();
        const details = store.open(add);
        store.pick(store.open({ block: "home", subject: null, params: {}, tail: "" }), card("Opt"));
        expect(picked(store, details)).toBe("Opt");
    });

    it("is gone with its Tab, and survives a reload", () => {
        const store = makeStore();
        const details = store.open(add);
        const a = store.open(cards("a"));
        store.pick(a, card("Sol Ring"));
        store.flush();
        const again = makeStore(JSON.parse(JSON.stringify(written.at(-1))));
        expect(picked(again, details)).toBe("Sol Ring");
        store.close([a]);
        expect(picked(store, details)).toBeUndefined();
    });
});

describe("the tag filter", () => {
    const filterIn = (store: WorkspaceStore, tab: string) => store.tagFilterOf(store.subjectOf(tab)!);

    it("is shared by all Tabs of a deck, and leaves other decks and collections alone", () => {
        const store = makeStore();
        const first = store.open(cards("a"));
        const second = store.duplicate(first)!;
        const tags = store.openBlock("statistics");
        store.toggleTagFilter(store.subjectOf(tags)!, "ramp");
        expect(filterIn(store, first)).toEqual(["ramp"]);
        expect(filterIn(store, second)).toEqual(["ramp"]);
        expect(filterIn(store, store.open(cards("b")))).toEqual([]);
        expect(filterIn(store, store.open(stacks("a")))).toEqual([]);
    });

    it("takes several tags, each of which goes again, or all at once", () => {
        const store = makeStore();
        store.toggleTagFilter(deck("a"), "ramp");
        store.toggleTagFilter(deck("a"), "removal");
        store.toggleTagFilter(deck("a"), "ramp");
        expect(store.tagFilterOf(deck("a"))).toEqual(["removal"]);
        store.toggleTagFilter(deck("a"), "ramp");
        store.clearTagFilter(deck("a"));
        expect(store.tagFilterOf(deck("a"))).toEqual([]);
    });

    it("tells the Tabs when it changes", () => {
        const store = makeStore();
        const told = vi.fn();
        store.subscribe(told);
        store.toggleTagFilter(deck("a"), "ramp");
        expect(told).toHaveBeenCalledTimes(1);
        store.clearTagFilter(deck("b"));
        expect(told).toHaveBeenCalledTimes(1);
    });

    it("takes every cards Tab that pages back to its first page, those of others stay", () => {
        const store = makeStore();
        const collection = stacks("a").subject;
        const first = store.open(stacks("a"));
        const second = store.duplicate(first)!;
        const other = store.open(stacks("b"));
        const tails = () => [first, second, other].map((id) => store.getState().arrangement.tabs[id].tail);
        const turn = () => {
            for (const id of [first, second, other]) store.navigate(id, "?q=elf&page=3");
        };
        turn();
        store.toggleTagFilter(collection, "ramp");
        expect(tails()).toEqual(["?q=elf&page=1", "?q=elf&page=1", "?q=elf&page=3"]);
        turn();
        store.clearTagFilter(collection);
        expect(tails()).toEqual(["?q=elf&page=1", "?q=elf&page=1", "?q=elf&page=3"]);
        turn();
        store.clearTagFilter(collection);
        expect(tails()[0]).toBe("?q=elf&page=3");
    });

    it("is neither saved nor part of the URL", () => {
        const store = makeStore();
        const tab = store.open(cards("a"));
        vi.runAllTimers();
        const saves = written.length;
        const href = store.hrefOf(tab);
        store.toggleTagFilter(deck("a"), "ramp");
        vi.runAllTimers();
        expect(written).toHaveLength(saves);
        expect(store.hrefOf(tab)).toBe(href);
        store.navigate(tab, "?view=list");
        vi.runAllTimers();
        expect(JSON.stringify(written.at(-1))).not.toContain("ramp");
        expect(filterIn(makeStore(written.at(-1)), tab)).toEqual([]);
    });

    it("stays when the deck is read through another door, and goes with the deck", () => {
        const store = makeStore();
        store.open(cards("a"));
        store.toggleTagFilter(deck("a"), "ramp");
        const elsewhere = { ...deck("a"), area: "collaborating" as const };
        store.relocate(deck("a"), elsewhere);
        expect(store.tagFilterOf(elsewhere)).toEqual(["ramp"]);
        store.dropSubjects([elsewhere]);
        expect(store.tagFilterOf(deck("a"))).toEqual([]);
    });
});

describe("whether a picked card can be seen", () => {
    const add = { block: "add", subject: null, params: {}, tail: "" };

    it("asks for a Tab on show", () => {
        const store = makeStore();
        const a = store.open(cards("a"));
        expect(store.showsPick(a, "add")).toBe(false);
        store.open(add);
        store.focus(a);
        expect(store.showsPick(a, "add")).toBe(true);
        store.toggle("right");
        expect(store.showsPick(a, "add")).toBe(false);
    });

    it("does not count a Tab that is bound to another deck", () => {
        const store = makeStore();
        const a = store.open(cards("a"));
        const details = store.open(add);
        store.bind(details);
        const b = store.open(cards("b"));
        expect(store.showsPick(b, "add")).toBe(false);
        expect(store.showsPick(a, "add")).toBe(true);
    });

    it("counts a following Tab for a pick without a deck, but not a bound one", () => {
        const store = makeStore();
        store.open(cards("a"));
        const details = store.open(add);
        const home = store.open({ block: "home", subject: null, params: {}, tail: "" });
        expect(store.showsPick(home, "add")).toBe(true);
        store.bind(details);
        expect(store.showsPick(home, "add")).toBe(false);
    });

    it("does not count a Tab behind the maximized group", () => {
        const store = makeStore();
        const a = store.open(cards("a"));
        const details = store.open(add);
        store.move(details, { group: (store.containerOf(a) as { group: string }).group, split: "right" });
        store.focus(a);
        expect(store.showsPick(a, "add")).toBe(true);
        store.toggleMaximized(a);
        expect(store.showsPick(a, "add")).toBe(false);
    });
});

describe("bringing a picked card into view", () => {
    const add = { block: "add", subject: null, params: {}, tail: "" };
    const shownTabs = (store: WorkspaceStore) =>
        Object.values(store.getState().arrangement.tabs).filter((tab) => tab.block === "add");

    it("opens a Tab where there is none, and stays in the one the card is picked in", () => {
        const store = makeStore();
        const a = store.open(cards("a"));
        store.revealPick(a, "add");
        expect(store.showsPick(a, "add")).toBe(true);
        expect(store.getState().arrangement.focused).toBe(a);
    });

    it("brings the Tab there is out of a collapsed edge", () => {
        const store = makeStore();
        const a = store.open(cards("a"));
        store.open(add);
        store.focus(a);
        store.toggle("right");
        store.revealPick(a, "add");
        expect(store.showsPick(a, "add")).toBe(true);
        expect(shownTabs(store)).toHaveLength(1);
        expect(store.getState().arrangement.focused).toBe(a);
    });

    it("opens another Tab where the one there is belongs to another deck", () => {
        const store = makeStore();
        store.open(cards("a"));
        store.bind(store.open(add));
        const b = store.open(cards("b"));
        store.revealPick(b, "add");
        expect(store.showsPick(b, "add")).toBe(true);
        expect(shownTabs(store)).toHaveLength(2);
    });

    it("works in the other Tab where it lies over the one the card is picked in", () => {
        const store = makeStore();
        const a = store.open(cards("a"));
        const details = store.open(add);
        store.move(details, store.containerOf(a) as { group: string });
        store.focus(a);
        store.revealPick(a, "add");
        expect(store.getState().arrangement.focused).toBe(details);
    });
});

describe("a deck that is read through another door", () => {
    it("moves its Tabs there, with what is known about it", () => {
        const store = makeStore();
        const id = store.open(cards("a"));
        const bystander = store.open(cards("b"));
        store.focus(id);
        store.describe(deck("a"), { name: "Atraxa", role: "Viewer" });
        const there = { ...deck("a"), area: "collaborating" as const };
        store.relocate(deck("a"), there);
        const { arrangement, actives, subjects } = store.getState();
        expect(arrangement.tabs[id].subject).toEqual(there);
        expect(arrangement.tabs[bystander].subject).toEqual(deck("b"));
        expect(actives.deck).toEqual(there);
        expect(subjects["deck:collaborating:a"]).toEqual({ name: "Atraxa", role: "Viewer" });
        expect(notices).toEqual([]);
    });
});
