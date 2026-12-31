/**
 * Keeps the browser's history and the Workspace together.
 *
 * Every history entry of the Workspace names its Tab. Focusing another Tab adds an entry,
 * a change inside a Tab replaces it. An entry without a Tab is a link somebody followed: it
 * opens or focuses a Tab, or lies over the Workspace as a Classic page.
 *
 * On a phone the entries stand for the full view, and what lies over it, such as the sheet, has an
 * entry of its own on top for as long as it is open. So going back closes it first, and an entry
 * under a sheet is always the full view it lies over.
 */

import type { RouterHistory } from "@tanstack/react-router";
import { layersOf } from "src/workspace/phone";
import type { Layers } from "src/workspace/phone";
import type { WorkspaceStore } from "src/workspace/workspace-store";

declare module "@tanstack/react-router" {
    /** What the Workspace notes in a history entry */
    interface HistoryState {
        /** The Tab the entry belongs to */
        tab?: string;
        /** Whether the next Tab takes the entry over, as after a stop in a tree */
        passing?: boolean;
        /** The Tab in the full view of a phone, `null` where none was open */
        base?: string | null;
        /** The Tab in the open sheet of a phone */
        sheet?: string | null;
        /** How many layers lie over the full view of a phone, which is how many entries lie above its own */
        layers?: number;
        /** Whether the Classic page was asked for although the Workspace has the area */
        classic?: boolean;
    }
}

/** The Workspace's hold on the browser's history */
export type UrlConnection = {
    /** The history as the Classic router sees it: it only hears about Classic pages */
    coverHistory: RouterHistory;
    /** Changes the part of a Tab's URL behind its block, as a step of its own for the back button if wanted */
    navigate: (id: string, tail: string, step?: boolean) => void;
    /** Opens the Classic page of a URL, also of one the Workspace has */
    openClassic: (href: string) => void;
    /** Leaves the Classic page for the active Tab */
    uncover: () => void;
    /** Leaves every URL to the Classic layout while there is no session, or takes over again */
    suspend: (suspended: boolean) => void;
    /** Lets go of the history */
    disconnect: () => void;
};

/** Where a login leads, which after an ended session means back to where the user was */
const LOGIN_LANDING = "/home";

/** What a history entry notes */
type EntryState = RouterHistory["location"]["state"];

/** Hears about navigation, as the history calls it */
type HistoryListener = Parameters<RouterHistory["subscribe"]>[0];

/**
 * Connects a Workspace to the browser's history
 *
 * @param store the Workspace
 * @param history the history
 * @param browses whether a building block is there to open others from, so that going back passes over it
 *
 * @returns the connection
 */
export function connectUrl(
    store: WorkspaceStore,
    history: RouterHistory,
    browses: (block: string) => boolean,
): UrlConnection {
    const coverListeners = new Set<HistoryListener>();
    let suspended = false;
    let resuming = false;
    let classicPath: string | null = null;
    let changing = false;
    let writing = false;
    let returning = false;
    let dropping: ReturnType<typeof setTimeout> | null = null;
    let written = history.location;
    let origin: { state: EntryState; above: boolean } | null = null;

    /** @returns what lies over what on a phone, where everything else has just the active Tab */
    function layers(): Layers {
        const state = store.getState();
        return store.phone ? layersOf(state) : { base: state.arrangement.focused, sheet: null, count: 0 };
    }

    /**
     * Writes an entry of the active Tab
     *
     * @param how whether it is a new one or takes the current one's place
     * @param id the active Tab
     * @param count how many layers it stands for
     */
    function write(how: "push" | "replace", id: string, count: number) {
        const { base, sheet } = layers();
        const tab = store.phone && count === 0 && base !== null ? base : id;
        const href = store.addressOf(tab, history.location.href);
        const passing = browses(store.getState().arrangement.tabs[tab].block) ? { passing: true } : {};
        const over = store.phone ? { base, sheet: count === 0 ? null : sheet, layers: count } : {};
        history.flush();
        writing = true;
        try {
            history[how](href, { tab, ...passing, ...over });
        } finally {
            writing = false;
        }
        written = history.location;
    }

    /**
     * Takes away the topmost entry, and goes on writing once the browser is there. It waits for the
     * event at hand to end: what closed a layer often opens something else right after, which then
     * takes the entry's place instead, and an entry pushed meanwhile would be the one to go.
     */
    function dropEntry() {
        if (dropping !== null) return;
        dropping = setTimeout(() => {
            dropping = null;
            if (!sync(true)) return;
            history.flush();
            returning = true;
            history.back();
        });
    }

    /**
     * Changes the Workspace in several steps, writing the history once at the end
     *
     * @param change the steps
     */
    function together(change: () => void) {
        changing = true;
        try {
            change();
        } finally {
            changing = false;
        }
        sync();
    }

    /**
     * Writes the active Tab into the history, as a new entry where another Tab was active
     *
     * @param settled whether the topmost entry may go right away
     *
     * @returns whether it has to go first
     */
    function sync(settled = false): boolean {
        const { cover, arrangement } = store.getState();
        const id = arrangement.focused;
        if (changing || suspended || returning || cover !== null || id === null) return false;
        const { base, count } = layers();
        const { state, href: current } = history.location;
        const link = state.tab === undefined;
        const above = link && (origin === null || origin.above);
        const under: EntryState = link ? (origin?.state ?? ({} as EntryState)) : state;
        const depth = under.layers ?? 0;
        const underBase = under.base === undefined ? under.tab : under.base;
        const drop = () => {
            if (!settled) dropEntry();
            return true;
        };
        const sameView = under.tab !== undefined && underBase === base;

        if (sameView && (depth > count || (above && depth > 0))) return drop();
        if (sameView && !above && depth === count) {
            if (state.tab !== id || store.addressOf(id, current) !== current) write("replace", id, count);
            return false;
        }
        let reached = depth;
        if (!sameView || link) {
            const closed = typeof underBase === "string" && !(underBase in arrangement.tabs);
            const takeOver = link || under.tab === undefined || under.passing === true || closed;
            if (!above && (depth > 1 || (depth === 1 && takeOver && !sameView))) return drop();
            reached = sameView && above && count > 0 ? 1 : 0;
            write(depth === 1 || takeOver ? "replace" : "push", id, reached);
        }
        while (reached < count) write("push", id, ++reached);
        return false;
    }

    /**
     * Lays the current URL over the Workspace as a Classic page
     */
    function coverUp() {
        store.setCover(history.location.href);
    }

    /**
     * Follows a URL that names no Tab
     *
     * @param redirected whether it took the place of the one before
     */
    function follow(redirected = false) {
        const { href, pathname, state } = history.location;
        const classic = state.classic === true || classicPath === pathname || (redirected && classicPath !== null);
        if (classic && state.classic !== true) {
            history.replace(href, { ...state, classic: true });
            return;
        }
        classicPath = classic ? pathname : null;
        if (suspended || classic) {
            coverUp();
            return;
        }
        const landed = resuming && pathname === LOGIN_LANDING;
        if (!pathname.startsWith("/auth/")) resuming = false;
        if (landed || pathname === "/") {
            store.setCover(null);
            sync();
            return;
        }
        const place = store.resolve(href);
        if (place === null) {
            coverUp();
            return;
        }
        together(() => {
            store.setCover(null);
            store.open(place);
        });
    }

    /**
     * Goes on past an entry that has nothing to show, after handing it to the active Tab
     *
     * @param direction where the user was going
     */
    function pass(direction: "BACK" | "FORWARD" | null) {
        store.setCover(null);
        const id = store.getState().arrangement.focused;
        if (direction === null || (direction === "BACK" && !history.canGoBack())) {
            sync();
            return;
        }
        if (id !== null) write("replace", id, 0);
        history.flush();
        if (direction === "BACK") history.back();
        else history.forward();
    }

    /**
     * Returns to what an entry stands for: its Tab, and on a phone the sheet that was open then
     *
     * @param state what the entry notes
     * @param href its URL
     */
    function revive(state: EntryState, href: string) {
        const { tabs } = store.getState().arrangement;
        together(() => {
            store.setCover(null);
            if (store.phone) {
                store.peel(0);
                for (const id of [state.base, state.sheet]) if (typeof id === "string" && id in tabs) store.focus(id);
            }
            if (state.tab !== undefined && state.tab in tabs) store.restore(state.tab, href);
        });
    }

    /**
     * Whether an entry is one the Workspace can still show
     *
     * @param state what the entry notes
     *
     * @returns whether its Tab is open, on a phone the one in the full view as well
     */
    function isOpen(state: EntryState): boolean {
        const { tabs } = store.getState().arrangement;
        const base = state.base ?? state.tab;
        return state.tab !== undefined && state.tab in tabs && base !== undefined && base in tabs;
    }

    const onNavigation: HistoryListener = (event) => {
        if (writing) return;
        const { type } = event.action;
        const direction = type === "BACK" || type === "FORWARD" ? type : null;
        const { href, state } = history.location;
        const { arrangement, cover } = store.getState();
        const from = written;
        written = history.location;
        origin = type === "PUSH" || type === "REPLACE" ? { state: from.state, above: type === "PUSH" } : null;
        if (returning) {
            returning = false;
            if (state.tab !== undefined) {
                sync();
                return;
            }
        }
        const closing =
            store.phone &&
            cover === null &&
            direction === "BACK" &&
            state.base !== undefined &&
            state.base === from.state.base &&
            (state.layers ?? 0) < (from.state.layers ?? 0);
        if (state.tab === undefined || suspended) {
            changing = true;
            store.setOverlay(null);
            changing = false;
            follow(type === "REPLACE");
        } else if (closing) {
            store.peel(state.layers ?? 0);
            sync();
        } else {
            classicPath = null;
            const here =
                cover === null &&
                state.tab === arrangement.focused &&
                href === from.href &&
                (state.layers ?? 0) === (from.state.layers ?? 0);
            if (!isOpen(state) || (direction !== null && here)) pass(direction);
            else if (type === "PUSH" || type === "REPLACE") together(() => store.setCover(null));
            else revive(state, href);
        }
        written = history.location;
        if (store.getState().cover !== null) for (const listener of [...coverListeners]) listener(event);
    };

    if (isOpen(written.state)) revive(written.state, written.href);
    else follow();
    const stopHistory = history.subscribe(onNavigation);
    const stopStore = store.subscribe(() => sync());
    sync();
    written = history.location;

    const coverHistory: RouterHistory = Object.create(history, {
        subscribe: {
            value: (listener: HistoryListener) => {
                coverListeners.add(listener);
                return () => coverListeners.delete(listener);
            },
        },
    });

    return {
        coverHistory,
        navigate: (id, tail, step = false) => {
            if (step && store.getState().arrangement.focused === id && store.getState().cover === null) {
                const { href, state } = history.location;
                const { tab, base, sheet, layers: count } = state;
                history.push(href, store.phone ? { tab, base, sheet, layers: count } : { tab });
            }
            store.navigate(id, tail);
        },
        openClassic: (href) => history.push(href, { classic: true }),
        uncover: () => {
            const { arrangement } = store.getState();
            const id = arrangement.focused;
            const base = store.phone ? (layers().base ?? id) : id;
            const href = base === null ? "/" : store.addressOf(base, history.location.href);
            history.push(href, base === null ? undefined : store.phone ? { tab: base, base } : { tab: base });
        },
        suspend: (next) => {
            if (next === suspended) return;
            suspended = next;
            resuming = !next;
            classicPath = null;
            if (suspended) return coverUp();
            const { state, href } = history.location;
            if (isOpen(state)) revive(state, href);
            else follow();
        },
        disconnect: () => {
            if (dropping !== null) clearTimeout(dropping);
            stopHistory();
            stopStore();
        },
    };
}
