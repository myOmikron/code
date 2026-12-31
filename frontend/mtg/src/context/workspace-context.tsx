import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useId,
    useMemo,
    useState,
    useSyncExternalStore,
} from "react";
import type { MeResponse } from "src/api/generated";
import type { ShortcutRow } from "src/context/shortcut-help-context";
import { useShortcuts } from "src/utils/use-shortcuts";
import type { Shortcuts } from "src/utils/use-shortcuts";
import { isShown } from "src/workspace/arrangement";
import type { Tab } from "src/workspace/arrangement";
import { blockById } from "src/workspace/blocks";
import type { BlockContext, BuildingBlock } from "src/workspace/building-block";
import type { CollectionStores } from "src/workspace/collection/collection-store";
import type { AdvisorSessions } from "src/workspace/deck/advisor-session";
import type { GoldfishGames } from "src/workspace/deck/goldfish-games";
import type { DeckStores } from "src/workspace/deck/deck-store";
import type { Place } from "src/workspace/places";
import type { SubjectInfo } from "src/workspace/saved-workspace";
import { subjectKey } from "src/workspace/subjects";
import type { SubjectRef } from "src/workspace/subjects";
import type { OpenOptions, PickedCard, WorkspaceState, WorkspaceStore } from "src/workspace/workspace-store";
import type { UrlConnection } from "src/workspace/workspace-url";

/** What the Workspace hands everything inside it */
export type Workspace = {
    /** Its state and every way to change it */
    store: WorkspaceStore;
    /** Its hold on the browser's history */
    url: UrlConnection;
    /** The decks its Tabs show, each open once */
    decks: DeckStores;
    /** The collections its Tabs show, each open once */
    collections: CollectionStores;
    /** What the advisor Tabs of each deck share */
    advisors: AdvisorSessions;
    /** The test games of its goldfish Tabs */
    goldfish: GoldfishGames;
    /** The Account it belongs to */
    account: MeResponse;
    /** The shortcuts each Tab lists, by Tab */
    shortcuts: Record<string, Array<ShortcutRow>>;
    /** Lists the shortcuts of a Tab in the shortcut help, `null` takes them away */
    listShortcuts: (tab: string, rows: Array<ShortcutRow> | null) => void;
    /** Logs out, asking first where that would lose unsaved input */
    logout: () => void;
};

const WorkspaceContext = createContext<Workspace | null>(null);

export const WorkspaceProvider = WorkspaceContext.Provider;

const TabIdContext = createContext<string | null>(null);

export const TabIdProvider = TabIdContext.Provider;

/** @returns the Workspace around the component */
export function useWorkspace(): Workspace {
    const value = useContext(WorkspaceContext);
    if (value === null) throw new Error("useWorkspace must be used inside the Workspace");
    return value;
}

/**
 * Reads a part of the Workspace's state and follows it
 *
 * @param select picks the part, which has to be the same object while nothing changed
 *
 * @returns the part
 */
export function useWorkspaceState<T>(select: (state: WorkspaceState) => T): T {
    const { store } = useWorkspace();
    return useSyncExternalStore(store.subscribe, () => select(store.getState()));
}

/** @returns the id of the Tab around the component */
export function useTabId(): string {
    const id = useContext(TabIdContext);
    if (id === null) throw new Error("useTabId must be used inside a Tab");
    return id;
}

/** @returns the Tab around the component, `undefined` in the moment it closes */
export function useTab(): Tab | undefined {
    const id = useTabId();
    return useWorkspaceState((state) => state.arrangement.tabs[id] as Tab | undefined);
}

/** @returns the building block of the Tab around the component */
export function useTabBlock(): BuildingBlock | undefined {
    const tab = useTab();
    return tab === undefined ? undefined : blockById(tab.block);
}

/**
 * Whether the Tab around the component is the active one, with nothing lying over the Workspace
 *
 * @returns whether shortcuts belong to it
 */
export function useTabActive(): boolean {
    const id = useTabId();
    return useWorkspaceState((state) => state.arrangement.focused === id && state.cover === null);
}

/**
 * Whether a field of the Tab around the component takes the cursor when it opens. Not on a phone,
 * where that would lay the on-screen keyboard over what the user just opened.
 *
 * @returns the answer of the moment it opened, which stays
 */
export function useTabAutoFocus(): boolean {
    const { store } = useWorkspace();
    const active = useTabActive();
    const [autoFocus] = useState(active && !store.phone);
    return autoFocus;
}

/**
 * Whether the user can see the Tab around the component, so that it is worth asking the server
 *
 * @returns whether it is on show, with nothing lying over the Workspace
 */
export function useTabShown(): boolean {
    const id = useTabId();
    return useWorkspaceState((state) => state.cover === null && isShown(state.arrangement, id));
}

/**
 * The deck or collection the Tab around the component shows: its own, or the active one for a
 * following Tab
 *
 * @returns the reference, `null` while there is none
 */
export function useTabSubject(): SubjectRef | null {
    const { store } = useWorkspace();
    const id = useTabId();
    return useSyncExternalStore(store.subscribe, () => store.subjectOf(id));
}

/**
 * What a Tab's URL carries behind its block: a deeper path, the search, or both
 *
 * @returns the part, and the way to change it; `step` makes the change one the back button undoes
 */
export function useTabTail(): [string, (tail: string, step?: boolean) => void] {
    const { url } = useWorkspace();
    const id = useTabId();
    const tail = useTab()?.tail ?? "";
    const navigate = useCallback((next: string, step?: boolean) => url.navigate(id, next, step), [url, id]);
    return [tail, navigate];
}

/**
 * State of a Tab's view that has no place in the URL. It survives hiding, closing with undo and
 * a reload, and a duplicate starts with a copy.
 *
 * @param key names the value within the Tab
 * @param initial the value at first, which has to survive JSON
 *
 * @returns the value and its setter
 */
export function useTabView<T>(key: string, initial: T): [T, (value: T) => void] {
    const { store } = useWorkspace();
    const id = useTabId();
    const kept = useSyncExternalStore(store.subscribe, () => store.view(id, key));
    const set = useCallback((value: T) => store.setView(id, key, value), [store, id, key]);
    return [kept === undefined ? initial : (kept as T), set];
}

/**
 * Notes unsaved input of a Tab: closing it asks first, and a preview is kept
 *
 * @param unsaved whether there is any right now
 */
export function useUnsavedInput(unsaved: boolean): void {
    const { store } = useWorkspace();
    const id = useTabId();
    const input = useId();
    useEffect(() => {
        store.setUnsaved(id, input, unsaved);
        return () => store.setUnsaved(id, input, false);
    }, [store, id, input, unsaved]);
}

/**
 * Notes that something runs in a Tab that must not vanish from sight, e.g. a test game. A following
 * Tab then stays with its deck when another one becomes active, and follows again once it is over.
 *
 * @param running whether something runs right now
 *
 * @returns whether the Tab stayed with its deck because of that
 */
export function useHoldSubject(running: boolean): boolean {
    const { store } = useWorkspace();
    const id = useTabId();
    const subject = useTabSubject()?.id;
    useEffect(() => {
        if (running) store.hold(id);
        else store.release(id);
    }, [store, id, running, subject]);
    return useSyncExternalStore(store.subscribe, () => store.isHeld(id));
}

/**
 * Shortcuts that act only while their Tab is the active one
 *
 * @param shortcuts what each key does, see {@link useShortcuts}
 * @param enabled whether they are live at all, e.g. `false` while a dialog is open
 */
export function useTabShortcuts(shortcuts: Shortcuts, enabled = true): void {
    useShortcuts(shortcuts, useTabActive() && enabled);
}

/**
 * Names the Tab around the component after what it shows; a deck's Tabs are named by
 * {@link useDescribeSubject} instead
 *
 * @param name the name, `null` while it is not known
 */
export function useTabName(name: string | null): void {
    const { store } = useWorkspace();
    const id = useTabId();
    useEffect(() => {
        if (name !== null) store.rename(id, name);
    }, [store, id, name]);
}

/** @returns turns the Tab around the component from a preview into an ordinary one, for edits */
export function useKeepTab(): () => void {
    const { store } = useWorkspace();
    const id = useTabId();
    return useCallback(() => store.keep(id), [store, id]);
}

/** @returns drops the Tab around the component with a notice, once the server says its thing is gone */
export function useTabGone(): () => void {
    const { store } = useWorkspace();
    const id = useTabId();
    return useCallback(() => {
        const subject = store.subjectOf(id);
        if (subject === null) store.dropTab(id);
        else store.dropSubjects([subject]);
    }, [store, id]);
}

/**
 * Picks a card in the Tab around the component, for the Tabs that show the picked card
 *
 * @returns picks it, `null` for none
 */
export function usePickCard(): (card: PickedCard | null) => void {
    const { store } = useWorkspace();
    const id = useTabId();
    return useCallback((card) => store.pick(id, card), [store, id]);
}

/**
 * The picked card for the Tab around the component: of its deck or collection, from the Tab that
 * was worked in last
 *
 * @returns the card, `null` for none
 */
export function usePickedCard(): PickedCard | null {
    const { store } = useWorkspace();
    const id = useTabId();
    return useSyncExternalStore(store.subscribe, () => store.pickedFor(id));
}

/** @returns opens a place, or focuses the Tab that shows it */
export function useOpenPlace(): (place: Place, options?: OpenOptions & SubjectInfoOption) => void {
    const { store } = useWorkspace();
    return useCallback(
        (place, { info, ...options } = {}) => {
            if (info !== undefined && place.subject !== null) store.describe(place.subject, info);
            store.open(place, options);
        },
        [store],
    );
}

/** What the opener already knows about the deck or collection, so that the Tab has its name at once */
export type SubjectInfoOption = {
    /** The name and the reader's role */
    info?: SubjectInfo;
};

/**
 * Notes the name and the role of a deck or collection for the titles of its Tabs
 *
 * @param ref the deck or collection, `null` while there is none
 * @param name its name, `null` while it is not known
 * @param role the reader's role on a deck
 */
export function useDescribeSubject(ref: SubjectRef | null, name: string | null, role?: SubjectInfo["role"]): void {
    const { store } = useWorkspace();
    const key = ref === null ? null : subjectKey(ref);
    useEffect(() => {
        if (ref !== null && name !== null) store.describe(ref, { name, role });
    }, [store, key, name, role]);
}

/**
 * What decides which building blocks are offered right now
 *
 * @returns gives the context of one block
 */
export function useBlockContext(): (block: BuildingBlock) => BlockContext {
    const { store, account } = useWorkspace();
    const actives = useWorkspaceState((state) => state.actives);
    const subjects = useWorkspaceState((state) => state.subjects);
    return useMemo(() => {
        void actives;
        return (block) => {
            const subject = block.subject === undefined ? null : store.activeOf(block.subject.kinds);
            const role = subject === null ? null : (subjects[subjectKey(subject)]?.role ?? null);
            return { account, subject, role };
        };
    }, [store, account, actives, subjects]);
}
