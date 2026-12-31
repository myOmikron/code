import type { ReactNode } from "react";

/** What a Tab is about. `href` is absent for Tabs without a URL (the explorer). */
export type TabSpec = { id: string; name: string; href?: string; preview?: boolean };

/** What the shell needs from a docking library */
export type Docking = {
    /** Every open Tab, including those never shown so far, whose `href` is the one they were saved with */
    tabs: () => TabSpec[];
    /** Brings a Tab to the front, expanding its edge if that is collapsed */
    activate: (id: string) => void;
    /** Opens a Tab in the middle; a preview Tab replaces the previous preview Tab */
    open: (spec: TabSpec) => void;
    /** Turns a preview Tab into an ordinary one */
    keep: (id: string) => void;
    undo: () => void;
    redo: () => void;
    save: () => string;
    load: (json: string) => void;
};

export type DockProps = {
    /** Hands the library's controls to the shell */
    onReady: (docking: Docking) => void;
    /** The Tab the user works in has changed */
    onActive: (id: string) => void;
    /** Whether undo and redo have something to do */
    onHistory: (canUndo: boolean, canRedo: boolean) => void;
    renderTab: (spec: TabSpec) => ReactNode;
};

export const initialTabs = {
    left: [{ id: "explorer", name: "Explorer" }],
    first: [
        { id: "a-cards", name: "Atraxa: cards", href: "/decks/atraxa/cards" },
        { id: "k-cards", name: "Krenko: cards", href: "/decks/krenko/cards?q=goblin" },
        { id: "a-goldfish", name: "Atraxa: goldfish", href: "/decks/atraxa/goldfish" },
        { id: "a-advisor", name: "Atraxa: advisor", href: "/decks/atraxa/advisor" },
    ],
    second: [{ id: "binder", name: "Binder", href: "/collections/binder" }],
    right: [{ id: "a-statistics", name: "Atraxa: statistics", href: "/decks/atraxa/statistics" }],
    bottom: [{ id: "a-history", name: "Atraxa: history", href: "/decks/atraxa/history" }],
} satisfies Record<string, TabSpec[]>;
