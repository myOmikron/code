import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { DeckCardResponse } from "src/api/generated";
import { changeLife, loadGame, newGame, saveGame } from "src/utils/goldfish";
import { forgetTabGames } from "src/utils/goldfish-tab-games";
import { GoldfishGames } from "src/workspace/deck/goldfish-games";
import type { SavedWorkspace } from "src/workspace/saved-workspace";
import { WorkspaceStore } from "src/workspace/workspace-store";

const subject = { kinds: ["deck" as const], areas: ["own" as const] };
const BLOCKS = [
    { id: "home", path: "/home", order: 0, dock: "middle" as const, start: "middle" as const },
    { id: "deck-cards", order: 1, dock: "middle" as const, subject: { ...subject, binding: "bound" as const } },
    {
        id: "deck-goldfish",
        order: 2,
        dock: "middle" as const,
        parallel: true,
        subject: { ...subject, binding: "following" as const },
    },
];
const deck = (id: string) => ({ kind: "deck" as const, area: "own" as const, id });
const cards = (id: string) => ({ block: "deck-cards", subject: deck(id), params: {}, tail: "" });
const library = Array.from({ length: 20 }, (_, index) => ({
    uuid: `entry-${index}`,
    printing: `printing-${index}`,
    zone: "Main",
    quantity: 1,
    foil: false,
    tags: [],
    card: { name: `Card ${index}` },
})) as unknown as Array<DeckCardResponse>;

let stored: Map<string, string>;
let windows: Array<EventTarget>;
let ids: number;

/**
 * Does something in one browser window and has the others told what changed in the storage
 *
 * @param at the window
 * @param run what happens there
 *
 * @returns what it answers
 */
function inside<T>(at: EventTarget, run: () => T): T {
    const changed: Array<string> = [];
    const localStorage = {
        length: stored.size,
        key: (index: number) => [...stored.keys()][index] ?? null,
        getItem: (key: string) => stored.get(key) ?? null,
        setItem: (key: string, value: string) => {
            if (stored.get(key) !== value) changed.push(key);
            stored.set(key, value);
        },
        removeItem: (key: string) => {
            if (stored.delete(key)) changed.push(key);
        },
    };
    vi.stubGlobal("window", Object.assign(at, { localStorage }));
    vi.stubGlobal("localStorage", localStorage);
    const answer = run();
    for (const key of changed) {
        for (const other of windows.filter((entry) => entry !== at)) {
            inside(other, () => other.dispatchEvent(Object.assign(new Event("storage"), { key })));
        }
    }
    return answer;
}

/**
 * The Workspace of a new browser window
 *
 * @param saved the arrangement it starts from, `null` for the first one
 * @param scope whose it is, on which kind of window
 *
 * @returns the ways to work in it
 */
function open(saved: SavedWorkspace | null = null, scope = "desktop.me") {
    const at = new EventTarget();
    const here = <T>(run: () => T) => inside(at, run);
    let kept: SavedWorkspace | null = saved;
    const store = new WorkspaceStore({
        blocks: BLOCKS,
        saved,
        save: (next) => (kept = next),
        notify: () => {},
        newId: () => `t${++ids}`,
    });
    const games = here(() => new GoldfishGames(store, scope));
    const close = here(() => games.connect());
    windows.push(at);
    const table = (tab: string) => games.table(tab, store.subjectOf(tab)!.id);
    return {
        store,
        games,
        here,
        table,
        life: (tab: string) => here(() => table(tab).getState().game?.life ?? null),
        play: (tab: string, life = 40) =>
            here(() => {
                table(tab).reset(newGame(library, new Map(), life));
                store.startRun(tab);
            }),
        saved: () => {
            store.flush();
            return structuredClone(kept!);
        },
        quit: () => {
            here(close);
            windows = windows.filter((entry) => entry !== at);
        },
    };
}

/** @returns a window with a running game of deck a at 40 life */
function playing() {
    const window = open();
    window.store.open(cards("a"));
    const tab = window.store.openBlock("deck-goldfish");
    window.play(tab);
    return { ...window, tab };
}

const kept = () => [...stored.keys()].filter((key) => key.startsWith("mtg.goldfish."));
const lose = (life: number) => (game: ReturnType<typeof newGame>) => changeLife(game, -life);

beforeEach(() => {
    vi.useFakeTimers();
    stored = new Map([["mtg.surface", "workspace"]]);
    windows = [];
    ids = 0;
});

afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
});

describe("the games of the goldfish Tabs", () => {
    it("run side by side for one deck, each with its own undo", () => {
        const { store, table, life, play, here, tab } = playing();
        const second = store.openBlock("deck-goldfish");
        expect(second).not.toBe(tab);
        play(second, 20);
        here(() => table(tab).apply(lose(3)));
        expect([life(tab), life(second)]).toEqual([37, 20]);
        expect(table(second).getState().undoable).toBe(false);
        here(() => table(tab).undo());
        expect([life(tab), life(second)]).toEqual([40, 20]);
    });

    it("are not copied to a duplicate, which stays with the deck and may be used by the menus", () => {
        const { store, life, tab } = playing();
        store.open(cards("b"));
        const copy = store.duplicate(tab)!;
        expect(life(copy)).toBeNull();
        expect(life(tab)).toBe(40);
        expect(store.subjectOf(copy)?.id).toBe("a");
        expect(store.isRunning(copy)).toBe(false);
        expect(store.openBlock("deck-goldfish")).toBe(copy);
    });

    it("survive a reload", () => {
        const first = playing();
        const second = first.store.openBlock("deck-goldfish");
        first.play(second, 20);
        const saved = first.saved();
        first.quit();
        const again = open(saved);
        expect([again.life(first.tab), again.life(second)]).toEqual([40, 20]);
    });

    it("leave the game of the Classic page alone", () => {
        const { store, here, tab, life } = playing();
        here(() => saveGame("a", newGame(library, new Map(), 7)));
        expect(life(tab)).toBe(40);
        here(() => store.close([tab]));
        expect(here(() => loadGame("a"))?.life).toBe(7);
        here(forgetTabGames);
        expect(kept()).toEqual(["mtg.goldfish.a"]);
    });
});

describe("a goldfish Tab that goes away", () => {
    it("takes its game with it, and comes back without", () => {
        const { store, here, tab, life } = playing();
        here(() => store.close([tab]));
        expect(kept()).toEqual([]);
        here(() => store.undo());
        expect(tab in store.getState().arrangement.tabs).toBe(true);
        expect(life(tab)).toBeNull();
        expect(store.isRunning(tab)).toBe(false);
    });

    it("does so whichever way it goes", () => {
        const ways: Array<(window: ReturnType<typeof playing>) => void> = [
            ({ store }) => store.reset(),
            ({ store }) => store.close(Object.keys(store.getState().arrangement.tabs)),
            ({ store, tab }) => {
                store.bind(tab);
                store.dropSubjects([deck("a")]);
            },
        ];
        for (const go of ways) {
            const window = playing();
            window.here(() => go(window));
            expect(kept()).toEqual([]);
            window.quit();
        }
    });

    it("does so as a preview that is replaced", () => {
        const { store, here, play } = open();
        store.open(cards("a"));
        const tab = store.openBlock("deck-goldfish", { preview: true });
        play(tab);
        here(() => store.open({ block: "home", subject: null, params: {}, tail: "" }));
        store.close([Object.values(store.getState().arrangement.tabs).find((entry) => entry.block === "home")!.id]);
        here(() => store.open({ block: "home", subject: null, params: {}, tail: "" }, { preview: true }));
        expect(tab in store.getState().arrangement.tabs).toBe(false);
        expect(kept()).toEqual([]);
    });

    it("does not bring a game back that is dealt too late", () => {
        const { store, here, table, tab } = playing();
        const late = table(tab);
        here(() => store.close([tab]));
        here(() => late.reset(newGame(library, new Map(), 40)));
        expect(kept()).toEqual([]);
    });
});

describe("a deleted deck", () => {
    it("takes its game out of a Tab that only follows", () => {
        const { store, here, tab } = playing();
        here(() => store.dropSubjects([deck("a")]));
        expect(tab in store.getState().arrangement.tabs).toBe(true);
        expect(store.isRunning(tab)).toBe(false);
        expect(kept()).toEqual([]);
    });
});

describe("saved games without a Tab", () => {
    it("are cleared at the start, only those of the same arrangement", () => {
        const phone = open(null, "phone.me");
        phone.store.open(cards("a"));
        const there = phone.store.openBlock("deck-goldfish");
        phone.play(there, 11);
        const phoneSaved = phone.saved();
        phone.quit();

        const first = playing();
        const before = first.saved();
        const lost = first.store.openBlock("deck-goldfish");
        first.play(lost, 20);
        first.quit();
        expect(kept()).toHaveLength(3);

        const again = open(before);
        expect(kept()).toHaveLength(2);
        expect(again.life(first.tab)).toBe(40);
        again.quit();
        expect(open(phoneSaved, "phone.me").life(there)).toBe(11);
    });

    it("no longer hold the Tab they ran in", () => {
        const { saved, quit, tab } = playing();
        const before = saved();
        quit();
        stored.clear();
        stored.set("mtg.surface", "workspace");
        const { store } = open(before);
        expect(store.isRunning(tab)).toBe(false);
    });
});

describe("a second browser window", () => {
    it("shows the same game in the same Tab, and the end of it", () => {
        const first = playing();
        const second = open(first.saved());
        first.here(() => first.table(first.tab).apply(lose(5)));
        expect(second.life(first.tab)).toBe(35);
        second.here(() => second.table(first.tab).reset(null));
        expect(first.life(first.tab)).toBeNull();
    });

    it("keeps the game when only the other window closes the Tab", () => {
        const first = playing();
        const second = open(first.saved());
        second.here(() => second.store.close([first.tab]));
        expect(first.life(first.tab)).toBe(40);
        expect(kept()).toHaveLength(1);
        first.here(() => first.store.close([first.tab]));
        expect(kept()).toEqual([]);
    });

    it("does not clear the game of a Tab only the first one has", () => {
        const first = playing();
        const before = first.saved();
        const own = first.store.openBlock("deck-goldfish");
        first.play(own, 20);
        open(before);
        expect(first.life(own)).toBe(20);
        expect(kept()).toHaveLength(2);
    });
});

describe("switching to the Classic layout", () => {
    const classic = () => {
        localStorage.setItem("mtg.surface", "classic");
        forgetTabGames();
    };

    it("deletes the games", () => {
        const { store, here, tab, saved, quit, play } = playing();
        here(classic);
        expect(kept()).toEqual([]);
        play(tab, 9);
        expect(kept()).toEqual([]);
        store.flush();
        const before = saved();
        quit();
        stored.set("mtg.surface", "workspace");
        const again = open(before);
        expect(again.life(tab)).toBeNull();
        expect(again.store.isRunning(tab)).toBe(false);
    });

    it("lets another window play on, but keeps nothing of it", () => {
        const first = playing();
        const second = open(first.saved());
        second.here(classic);
        expect(first.life(first.tab)).toBe(40);
        first.here(() => first.table(first.tab).apply(lose(1)));
        expect(first.life(first.tab)).toBe(39);
        expect(kept()).toEqual([]);
    });
});
