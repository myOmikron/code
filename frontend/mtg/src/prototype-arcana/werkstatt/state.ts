// PROTOTYPE — throwaway. The Werkstatt's memory: how the panels are laid out, which
// tabs are open, and the Orakel log. Kept in browser storage so the layout survives
// moving between the three routes; every access is guarded, storage may be gone.
import { useEffect, useState, useSyncExternalStore } from "react";

export type Layout = {
    /** Primary sidebar (explorer & co.) */
    left: boolean;
    leftW: number;
    /** Which view the primary sidebar shows */
    view: "explorer" | "suche" | "schatz";
    /** Secondary sidebar (inspector) */
    right: boolean;
    rightW: number;
    /** Bottom panel */
    bottom: boolean;
    bottomH: number;
    panel: string;
    /** Whether the builder's editor is split into list | search */
    split: boolean;
    splitW: number;
};

const LAYOUT_KEY = "arcana-ws-layout";
const DEFAULT_LAYOUT: Layout = {
    left: true,
    leftW: 260,
    view: "explorer",
    right: true,
    rightW: 300,
    bottom: true,
    bottomH: 190,
    panel: "kurve",
    split: true,
    splitW: 520,
};

const read = <T>(storage: "local" | "session", key: string, fallback: T): T => {
    try {
        const raw = (storage === "local" ? localStorage : sessionStorage).getItem(key);
        return raw === null ? fallback : { ...fallback, ...JSON.parse(raw) };
    } catch {
        return fallback;
    }
};

const write = (storage: "local" | "session", key: string, value: unknown) => {
    try {
        (storage === "local" ? localStorage : sessionStorage).setItem(key, JSON.stringify(value));
    } catch {
        // storage may be blocked; the layout then simply resets on the next page
    }
};

/** @returns the layout and a setter that merges a patch into it */
export function useLayout() {
    const [layout, setLayout] = useState<Layout>(() => read("local", LAYOUT_KEY, DEFAULT_LAYOUT));
    useEffect(() => write("local", LAYOUT_KEY, layout), [layout]);
    const patch = (change: Partial<Layout> | ((now: Layout) => Partial<Layout>)) =>
        setLayout((now) => ({ ...now, ...(typeof change === "function" ? change(now) : change) }));
    return [layout, patch] as const;
}

/** @returns whether the screen is wide enough for docked sidebars */
export function useWide() {
    const query = "(min-width: 768px)";
    const [wide, setWide] = useState(() => typeof window === "undefined" || window.matchMedia(query).matches);
    useEffect(() => {
        const media = window.matchMedia(query);
        const on = () => setWide(media.matches);
        media.addEventListener("change", on);
        return () => media.removeEventListener("change", on);
    }, []);
    return wide;
}

// ───────────────────────────── tabs ─────────────────────────────

export type EditorTab = { href: string; label: string; kind: "home" | "decks" | "deck"; seed: string };

const TABS_KEY = "arcana-ws-tabs";

/**
 * The open editor tabs; the page being looked at is always among them.
 *
 * @param current the tab of the current route
 * @returns the tabs and a function closing one
 */
export function useTabs(current: EditorTab) {
    const [tabs, setTabs] = useState<Array<EditorTab>>(() => {
        const stored = read<{ tabs: Array<EditorTab> }>("local", TABS_KEY, { tabs: [] }).tabs;
        return stored.some((tab) => tab.href === current.href) ? stored : [...stored, current];
    });
    useEffect(() => {
        setTabs((now) =>
            now.some((tab) => tab.href === current.href)
                ? now.map((tab) => (tab.href === current.href ? current : tab))
                : [...now, current],
        );
    }, [current.href, current.label]);
    useEffect(() => write("local", TABS_KEY, { tabs }), [tabs]);
    const close = (href: string) => setTabs((now) => now.filter((tab) => tab.href !== href));
    return [tabs, close] as const;
}

// ───────────────────────────── the Orakel log ─────────────────────────────

export type OracleEntry = { at: number; text: string; kind: "info" | "add" | "remove" | "nav" };

const LOG_KEY = "arcana-ws-log";
let entries: Array<OracleEntry> = read<{ entries: Array<OracleEntry> }>("session", LOG_KEY, { entries: [] }).entries;
const listeners = new Set<() => void>();

/**
 * Writes a line into the Orakel
 *
 * @param text what happened
 * @param kind what sort of thing it was
 */
export function oracle(text: string, kind: OracleEntry["kind"] = "info") {
    entries = [{ at: Date.now(), text, kind }, ...entries].slice(0, 200);
    write("session", LOG_KEY, { entries });
    listeners.forEach((listener) => listener());
}

/** @returns the Orakel's lines, newest first */
export function useOracle() {
    return useSyncExternalStore(
        (listener) => {
            listeners.add(listener);
            return () => listeners.delete(listener);
        },
        () => entries,
    );
}
