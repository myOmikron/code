/**
 * Keeps the browser's history and the Workspace together.
 *
 * Every history entry of the Workspace names its Tab. Focusing another Tab adds an entry,
 * a change inside a Tab replaces it. An entry without a Tab is a link somebody followed: it
 * opens or focuses a Tab, or lies over the Workspace as a Classic page.
 */

import type { RouterHistory } from "@tanstack/react-router";
import type { WorkspaceStore } from "src/workspace/workspace-store";

declare module "@tanstack/react-router" {
    /** What the Workspace notes in a history entry */
    interface HistoryState {
        /** The Tab the entry belongs to */
        tab?: string;
        /** Whether the next Tab takes the entry over, as after a stop in a tree */
        passing?: boolean;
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

    /** Writes the active Tab into the history, as a new entry where another Tab was active */
    function sync() {
        const { cover, arrangement } = store.getState();
        const id = arrangement.focused;
        if (changing || suspended || cover !== null || id === null) return;
        const { href: current, state } = history.location;
        const href = store.hrefOf(id) ?? current;
        if (state.tab === id && href === current) return;
        const entry = browses(arrangement.tabs[id].block) ? { tab: id, passing: true } : { tab: id };
        const takeOver =
            state.tab === undefined || state.tab === id || state.passing === true || !(state.tab in arrangement.tabs);
        if (takeOver) history.replace(href, entry);
        else history.push(href, entry);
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
        sync();
        history.flush();
        if (direction === "BACK" && history.canGoBack()) history.back();
        if (direction === "FORWARD") history.forward();
    }

    const onNavigation: HistoryListener = (event) => {
        const { type } = event.action;
        const direction = type === "BACK" || type === "FORWARD" ? type : null;
        const { href, state } = history.location;
        const { arrangement, cover } = store.getState();
        if (state.tab === undefined || suspended) {
            follow(type === "REPLACE");
        } else {
            classicPath = null;
            const open = state.tab in arrangement.tabs;
            const here = cover === null && state.tab === arrangement.focused && href === written;
            if (!open || (direction !== null && here)) {
                pass(direction);
            } else {
                const { tab } = state;
                together(() => {
                    store.setCover(null);
                    if (type !== "PUSH" && type !== "REPLACE") store.restore(tab, href);
                });
            }
        }
        written = history.location.href;
        if (store.getState().cover !== null) for (const listener of [...coverListeners]) listener(event);
    };

    let written = history.location.href;
    const { tab } = history.location.state;
    if (tab !== undefined && tab in store.getState().arrangement.tabs) {
        store.restore(tab, written);
    } else {
        follow();
    }
    const stopHistory = history.subscribe(onNavigation);
    const stopStore = store.subscribe(sync);
    sync();
    written = history.location.href;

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
                history.push(href, { tab: state.tab });
            }
            store.navigate(id, tail);
        },
        openClassic: (href) => history.push(href, { classic: true }),
        uncover: () => {
            const { arrangement } = store.getState();
            const id = arrangement.focused;
            const href = (id === null ? null : store.hrefOf(id)) ?? "/";
            history.push(href, id === null ? undefined : { tab: id });
        },
        suspend: (next) => {
            if (next === suspended) return;
            suspended = next;
            resuming = !next;
            classicPath = null;
            if (suspended) return coverUp();
            const id = history.location.state.tab;
            if (id !== undefined && id in store.getState().arrangement.tabs) {
                together(() => {
                    store.setCover(null);
                    store.restore(id, history.location.href);
                });
            } else {
                follow();
            }
        },
        disconnect: () => {
            stopHistory();
            stopStore();
        },
    };
}
