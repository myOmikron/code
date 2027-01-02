/**
 * The state of the Workspace: which Tabs are open and where, the Active deck, what each Tab
 * keeps about its view, unsaved input and undo. Knows neither React nor the docking library.
 */

import {
    addTab,
    changeTab,
    closeTabs,
    collapseEdge,
    keepOneSide,
    containerOf,
    duplicateTab,
    focusTab,
    isShown,
    keepTab,
    moveTab,
    openEdge,
    restoreInto,
    sameContainer,
    settleFocus,
    shiftTab,
    toggleEdge,
    toggleMaximized,
    withoutUntouched,
} from "src/workspace/arrangement";
import type { Arrangement, Container, Destination, Side, Tab } from "src/workspace/arrangement";
import { hrefOf, resolveHref } from "src/workspace/places";
import type { Place } from "src/workspace/places";
import { firstArrangement, withJoining } from "src/workspace/saved-workspace";
import type { Actives, SavedWorkspace, StartingBlock, SubjectInfo, TabView } from "src/workspace/saved-workspace";
import { sameSubject, subjectKey } from "src/workspace/subjects";
import type { SubjectKind, SubjectRef } from "src/workspace/subjects";
import { tagFilterOf, withTagToggled, withoutTagFilters } from "src/workspace/tag-filter";
import type { TagFilter, TagFilters } from "src/workspace/tag-filter";

/** The part of a building block the store works with */
export type StoreBlock = StartingBlock & {
    /** Where its Tabs open */
    dock: Side | "middle";
    /** Whether what runs in a Tab is that Tab's own, so that another one is worth opening beside it */
    parallel?: boolean;
    /** Whether one Tab of it is all there is to see, so that it cannot be duplicated */
    single?: boolean;
    /** Whether it is of no use without a pointer, and so left out on a phone */
    needsPointer?: boolean;
    /** Takes the part of the URL behind it back to the first page, for a block that pages what a tag filter narrows */
    firstPage?: (tail: string) => string;
};

/** Something the user should be told in passing */
export type Notice = {
    /** Tabs were dropped because what they showed is deleted or no longer accessible */
    kind: "dropped";
    /** What is gone, by name; `null` for what never had one */
    names: Array<string | null>;
};

/** A card the user picked in a Tab, for the card details to show */
export type PickedCard = {
    /** Its printing */
    printing: string;
    /** Its name, `null` where the catalog does not know the printing */
    name: string | null;
    /** The Deck entry or collection entry it was picked in, `null` for e.g. a search hit */
    entry: string | null;
};

/** The picked card as a Tab keeps it */
type Pick = {
    /** The card */
    card: PickedCard;
    /** Its rank: higher for the Tab that was worked in later */
    rank: number;
};

/** Where a Tab keeps its picked card */
const PICKED = "picked";

/**
 * Something that runs in a Tab and must not vanish from sight, such as a test game: `watched` while
 * the Tab shows its deck or collection anyway, `kept` once the Tab was bound to it because of that
 */
type Run = "watched" | "kept";

/** Where a Tab keeps its {@link Run} */
const RUN = "run";

/**
 * Where a Tab of a block with several paths keeps the {@link Arrival} it has yet to show, which it
 * takes away once it has
 */
export const ARRIVAL = "arrival";

/** That a path led to a Tab, a new object each time */
export type Arrival = {
    /** Which of the paths of its block */
    path: string;
};

/**
 * What lies over the Tabs of a phone until it is closed: the Tab switcher, the areas without a
 * place in the bar, the command palette, the menu that opens another Tab, the menu of a Tab, or
 * something a Tab lays over itself
 */
export type Overlay = "switcher" | "areas" | "search" | "add" | { menu: string } | { within: string };

/** What the Workspace shows */
export type WorkspaceState = {
    /** Where the Tabs lie */
    arrangement: Arrangement;
    /** The Active deck and the active collection */
    actives: Actives;
    /** What is known about decks and collections, by {@link subjectKey} */
    subjects: Record<string, SubjectInfo>;
    /** The tags whose cards show, by deck and collection; never stored, so that a reload shows every card */
    tagFilters: TagFilters;
    /** Whether a close or a move can be undone */
    canUndo: boolean;
    /** The Tabs with unsaved input a pending close would lose, `null` while nothing is asked */
    asking: Array<string> | null;
    /** The URL of the Classic page lying over the Workspace, `null` while the Workspace shows */
    cover: string | null;
    /** What lies over the Tabs of a phone, `null` for nothing */
    overlay: Overlay | null;
};

/** What a {@link WorkspaceStore} is made from */
export type WorkspaceStoreOptions = {
    /** The building blocks there are */
    blocks: Array<StoreBlock>;
    /** The Workspace as it was stored, `null` on a first start */
    saved: SavedWorkspace | null;
    /** Stores the Workspace */
    save: (saved: SavedWorkspace) => void;
    /** Tells the user something */
    notify: (notice: Notice) => void;
    /** Makes a new, unique id */
    newId?: () => string;
    /** Whether a single Tab shows at a time, with a sheet from below over it */
    phone?: boolean;
    /** Whether the window right now only has room for one of the left and right edges beside the middle */
    cramped?: () => boolean;
};

/** How a place is opened */
export type OpenOptions = {
    /** Opens a preview Tab, which the next preview replaces */
    preview?: boolean;
    /** The edge or group the Tab is wanted in, also one that is open already; a new one else opens where the block belongs */
    at?: Container;
    /** Shows a Tab of the middle by itself, folding the sheet of a phone away */
    alone?: boolean;
    /** Passes over Tabs with something running in them */
    idle?: boolean;
    /** The deck or collection to make the active one with it, for a place that names none itself */
    about?: SubjectRef | null;
};

/** One step that can be undone */
type UndoStep = {
    /** The arrangement before it */
    before: Arrangement;
    /** Whether the edges had opened by themselves before it */
    edgesOpened: boolean;
    /** The Tabs it closed */
    closed: Array<string>;
    /** The arrangement it put in instead, absent where it only changed the one there was */
    made?: Arrangement;
};

/** How many steps can be undone */
const UNDO_LIMIT = 50;

/** How long after a change the Workspace is stored, in ms */
const SAVE_DELAY = 250;

/**
 * An id no other Tab has
 *
 * @returns the id
 */
function randomId(): string {
    return `t${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * The active one of the given kinds, the latest where several are active
 *
 * @param actives the active ones
 * @param kinds the kinds in question
 *
 * @returns the deck or collection, `null` where none is active
 */
function activeIn(actives: Actives, kinds: Array<SubjectKind>): SubjectRef | null {
    if (actives.last !== null && kinds.includes(actives.last)) return actives[actives.last];
    return kinds.map((kind) => actives[kind]).find((ref) => ref !== null) ?? null;
}

/**
 * Whether a building block shows decks or collections of this kind, read through this door
 *
 * @param block the building block
 * @param ref the deck or collection, `null` for none
 *
 * @returns whether it does
 */
function isAbout(block: StoreBlock, ref: SubjectRef | null): boolean {
    const { subject } = block;
    return (
        ref !== null && subject !== undefined && subject.kinds.includes(ref.kind) && subject.areas.includes(ref.area)
    );
}

/**
 * Whether two references mean the same deck or collection, whichever way the reader comes to it
 *
 * @param left one reference
 * @param right the other
 *
 * @returns whether they do
 */
function sameThing(left: SubjectRef | null, right: SubjectRef | null): boolean {
    return left?.kind === right?.kind && left?.id === right?.id;
}

/**
 * What a Tab's URL carries on to another deck or collection: the search, but not a deeper path,
 * which names something of the one before
 *
 * @param tail the part of the URL behind the block
 *
 * @returns the part that stays
 */
function tailWithoutPath(tail: string): string {
    const mark = tail.indexOf("?");
    return mark === -1 ? "" : tail.slice(mark);
}

/** Holds the Workspace of one Account and changes it */
export class WorkspaceStore {
    private readonly blocks: Map<string, StoreBlock>;
    private readonly options: WorkspaceStoreOptions;
    private readonly newId: () => string;
    private readonly listeners = new Set<() => void>();
    private readonly views = new Map<string, TabView>();
    private readonly unsaved = new Map<string, Set<string>>();
    private readonly gone = new Set<string>();
    private readonly goneListeners = new Set<(refs: Array<SubjectRef>) => void>();
    private undoSteps: Array<UndoStep> = [];
    private edgesOpened: boolean;
    private confirmed: (() => void) | null = null;
    private saving: ReturnType<typeof setTimeout> | null = null;
    private state: WorkspaceState;

    /**
     * Starts from what was stored, or from the first arrangement
     *
     * @param options the blocks, the stored Workspace and the ways out
     */
    constructor(options: WorkspaceStoreOptions) {
        this.options = options;
        this.newId = options.newId ?? randomId;
        this.blocks = new Map(options.blocks.map((block) => [block.id, block]));
        const { saved } = options;
        this.edgesOpened = saved?.edgesOpened ?? false;
        this.state = {
            arrangement:
                saved === null
                    ? firstArrangement(options.blocks, () => this.newId())
                    : withJoining(saved, options.blocks, () => this.newId(), options.cramped?.() === true),
            actives: saved?.actives ?? { deck: null, collection: null, last: null },
            subjects: saved?.subjects ?? {},
            tagFilters: {},
            canUndo: false,
            asking: null,
            cover: null,
            overlay: null,
        };
        for (const [id, view] of Object.entries(saved?.views ?? {})) this.views.set(id, view);
    }

    /** @returns the current state, the same object until something changes */
    getState = (): WorkspaceState => this.state;

    /**
     * Registers a listener for every change
     *
     * @param listener called after a change
     *
     * @returns the way to stop listening
     */
    subscribe = (listener: () => void): (() => void) => {
        this.listeners.add(listener);
        return () => this.listeners.delete(listener);
    };

    /**
     * Registers a listener for decks and collections that are deleted or no longer accessible
     *
     * @param listener called with them, after their Tabs closed
     *
     * @returns the way to stop listening
     */
    subscribeGone = (listener: (refs: Array<SubjectRef>) => void): (() => void) => {
        this.goneListeners.add(listener);
        return () => this.goneListeners.delete(listener);
    };

    /** Fits the open edges into a window that changed its size */
    fit() {
        this.commit({});
    }

    /**
     * Applies a change and tells everybody, or does nothing where nothing changed
     *
     * @param change the parts of the state that change
     * @param about the deck or collection it opens, `null` for none
     */
    private commit(change: Partial<WorkspaceState>, about: SubjectRef | null = null) {
        const next = { ...this.state, ...change };
        const id = next.arrangement.focused;
        let opened = about;
        if (id !== null && id !== this.state.arrangement.focused) {
            opened = next.arrangement.tabs[id].subject ?? about;
            const pick = this.pickOf(id);
            if (pick !== undefined) this.setView(id, PICKED, { ...pick, rank: this.nextRank() }, true);
        }
        if (opened !== null) next.actives = this.activated(next.actives, opened);
        if (next.actives !== this.state.actives) next.arrangement = this.followed(next);
        if (opened !== null && !this.edgesOpened && !this.phone) {
            this.undoSteps = this.undoSteps.map((step) =>
                step.edgesOpened ? step : { ...step, before: this.withOpenEdges(step.before) },
            );
            next.arrangement = this.withOpenEdges(next.arrangement);
            this.edgesOpened = true;
        }
        if (this.options.cramped?.() === true) next.arrangement = keepOneSide(this.state.arrangement, next.arrangement);
        next.canUndo = this.undoSteps.length > 0;
        const keys = Object.keys(next) as Array<keyof WorkspaceState>;
        if (keys.every((key) => next[key] === this.state[key])) return;
        const { arrangement, actives, subjects } = this.state;
        this.state = next;
        if (next.arrangement !== arrangement || next.actives !== actives || next.subjects !== subjects) this.saveSoon();
        this.emit();
    }

    /**
     * Has the following Tabs change over to what is active next. A Tab with something running in it
     * is bound to what it showed instead.
     *
     * @param next the state about to be taken over
     *
     * @returns its arrangement, the same object where nothing changes
     */
    private followed(next: WorkspaceState): Arrangement {
        const { actives, arrangement } = this.state;
        let changed = next.arrangement;
        for (const [id, tab] of Object.entries(next.arrangement.tabs)) {
            const kinds = this.blocks.get(tab.block)?.subject?.kinds;
            const known = arrangement.tabs[id];
            if (kinds === undefined || tab.subject !== null || known?.subject !== null) continue;
            const before = activeIn(actives, kinds);
            const after = activeIn(next.actives, kinds);
            if (before === null || after === null || sameThing(before, after)) continue;
            if (this.isRunning(id)) {
                this.setView(id, RUN, "kept" satisfies Run, true);
                changed = changeTab(changed, id, { subject: before });
            } else if (tab.tail === known.tail) {
                changed = changeTab(changed, id, { tail: tailWithoutPath(tab.tail) });
            }
        }
        return changed;
    }

    /**
     * Opens the edges that are about a deck or collection, as the first one does by itself
     *
     * @param arrangement the arrangement
     *
     * @returns the arrangement with the right and bottom edges open, just the bottom one where there is
     * only room for one side edge
     */
    private withOpenEdges(arrangement: Arrangement): Arrangement {
        const sides: Array<Side> = this.options.cramped?.() === true ? ["bottom"] : ["right", "bottom"];
        return sides.reduce(openEdge, arrangement);
    }

    /** Tells every listener */
    private emit() {
        for (const listener of [...this.listeners]) listener();
    }

    /** Stores the Workspace in a moment */
    private saveSoon() {
        if (this.saving !== null) return;
        this.saving = setTimeout(() => this.flush(), SAVE_DELAY);
    }

    /** Stores the Workspace now, if it changed since it was stored last */
    flush() {
        if (this.saving === null) return;
        clearTimeout(this.saving);
        this.saving = null;
        const { arrangement, actives, subjects } = this.state;
        const used = new Set(
            [actives.deck, actives.collection, ...Object.values(arrangement.tabs).map((tab) => tab.subject)]
                .filter((ref) => ref !== null)
                .map(subjectKey),
        );
        this.options.save({
            version: 1,
            arrangement,
            actives,
            edgesOpened: this.edgesOpened,
            joined: this.options.blocks.filter((block) => block.joins === true).map((block) => block.id),
            subjects: Object.fromEntries(Object.entries(subjects).filter(([key]) => used.has(key))),
            views: Object.fromEntries([...this.views].filter(([id]) => id in arrangement.tabs)),
        });
    }

    /**
     * Makes a deck or collection the active one of its kind
     *
     * @param actives the active ones so far
     * @param ref the new one
     *
     * @returns the active ones, the same object where nothing changes
     */
    private activated(actives: Actives, ref: SubjectRef): Actives {
        if (sameSubject(actives[ref.kind], ref) && actives.last === ref.kind) return actives;
        return { ...actives, [ref.kind]: ref, last: ref.kind };
    }

    /**
     * The active one of the given kinds, the latest where several are active
     *
     * @param kinds the kinds in question
     *
     * @returns the deck or collection, `null` where none is active
     */
    activeOf(kinds: Array<SubjectKind>): SubjectRef | null {
        return activeIn(this.state.actives, kinds);
    }

    /**
     * The deck or collection a Tab shows right now
     *
     * @param id the Tab
     *
     * @returns its own one, the active one for a following Tab, `null` for a Tab without any
     */
    subjectOf(id: string): SubjectRef | null {
        const tab = this.state.arrangement.tabs[id];
        const subject = tab === undefined ? undefined : this.blocks.get(tab.block)?.subject;
        if (tab === undefined || subject === undefined) return null;
        return tab.subject ?? this.activeOf(subject.kinds);
    }

    /**
     * Whether a Tab shows whatever is active
     *
     * @param id the Tab
     *
     * @returns whether it is a following Tab
     */
    follows(id: string): boolean {
        const tab = this.state.arrangement.tabs[id];
        return tab !== undefined && tab.subject === null && this.blocks.get(tab.block)?.subject !== undefined;
    }

    /**
     * The URL of a Tab
     *
     * @param id the Tab
     *
     * @returns the URL below the origin, `null` for a Tab without one
     */
    hrefOf(id: string): string | null {
        const tab = this.state.arrangement.tabs[id];
        const block = tab === undefined ? undefined : this.blocks.get(tab.block);
        return tab === undefined || block === undefined ? null : hrefOf(block, tab, this.subjectOf(id));
    }

    /**
     * The URL to show for a Tab, which a new browser window can open: its own, or for a Tab without
     * one that of its deck or collection
     *
     * @param id the Tab
     * @param current the URL that shows now, which stays where it is about the same
     *
     * @returns the URL below the origin, the bare origin for a Tab with nothing to name
     */
    addressOf(id: string, current: string): string {
        const own = this.hrefOf(id);
        if (own !== null) return own;
        const subject = this.subjectOf(id);
        const place = this.resolve(current);
        if (place !== null && sameThing(place.subject, subject)) return current;
        const main = [...this.blocks.values()].find(
            (block) => block.subject?.index === true && isAbout(block, subject),
        );
        return (main === undefined ? null : hrefOf(main, { params: {}, tail: "" }, subject)) ?? "/";
    }

    /**
     * The place a URL stands for
     *
     * @param href the URL below the origin
     *
     * @returns the place, `null` where the Workspace does not have the area
     */
    resolve(href: string): Place | null {
        return resolveHref([...this.blocks.values()], href);
    }

    /**
     * Finds the Tab that shows a place, one that lies where it is asked for, the active or a visible
     * one first. For a building block without a deck or collection of its own that is one that
     * follows, else one that is bound to what is active. A following Tab with something running in it
     * only counts for the deck or collection it shows already, since it will not change over.
     *
     * @param place the place
     * @param about the deck or collection that is the active one once it is open, `null` for no change
     * @param idle whether to pass over Tabs with something running in them
     * @param at the edge or group the Tab is asked for, if any
     *
     * @returns the Tab, `undefined` where none does
     */
    private find(place: Place, about: SubjectRef | null, idle: boolean, at?: Container): Tab | undefined {
        const { arrangement } = this.state;
        const kinds = this.blocks.get(place.block)?.subject?.kinds ?? [];
        const wanted = about ?? this.activeOf(kinds);
        const held = (tab: Tab) => this.follows(tab.id) && !sameThing(this.subjectOf(tab.id), wanted);
        const same = Object.values(arrangement.tabs).filter(
            (tab) =>
                tab.block === place.block &&
                !(this.isRunning(tab.id) && (idle || held(tab))) &&
                Object.keys({ ...tab.params, ...place.params }).every((key) => tab.params[key] === place.params[key]),
        );
        const showing = same.filter((tab) => sameSubject(tab.subject, place.subject));
        const following = same.filter((tab) => this.follows(tab.id));
        const boundToActive = same.filter(
            (tab) => place.subject === null && tab.subject !== null && sameThing(tab.subject, wanted),
        );
        const candidates = [showing, following, boundToActive].find((tabs) => tabs.length > 0) ?? [];
        return (
            candidates.find((tab) => at !== undefined && sameContainer(containerOf(arrangement, tab.id), at)) ??
            candidates.find((tab) => tab.id === arrangement.focused) ??
            candidates.find((tab) => isShown(arrangement, tab.id)) ??
            candidates[0]
        );
    }

    /**
     * Opens a place, or focuses the Tab that already shows it, which moves to the edge or group
     * that was asked for
     *
     * @param place the building block and what it is about
     * @param options whether as a preview, and where
     *
     * @returns the Tab's id
     */
    open(place: Place, options: OpenOptions = {}): string {
        const { preview = false, at, alone = false, idle = false } = options;
        const block = this.blocks.get(place.block);
        if (block === undefined) throw new Error(`there is no building block "${place.block}"`);
        const about = options.about ?? place.subject;
        const found = this.find(place, about, idle, at);
        if (found !== undefined) {
            let { arrangement } = this.state;
            if (!preview) arrangement = keepTab(arrangement, found.id);
            if (place.path !== undefined && place.path !== found.path) {
                arrangement = changeTab(arrangement, found.id, { path: place.path, tail: place.tail });
            } else if (place.tail !== "" && place.tail !== found.tail) {
                arrangement = changeTab(arrangement, found.id, { tail: place.tail });
            }
            if (at !== undefined) {
                const moved = moveTab(arrangement, found.id, at, this.newId());
                if (!sameContainer(containerOf(moved, found.id), containerOf(arrangement, found.id))) this.remember([]);
                arrangement = moved;
            }
            this.commit({ arrangement: this.shown(focusTab(arrangement, found.id), alone) }, about);
            this.arrive(found.id, place);
            return found.id;
        }
        const id = this.newId();
        const tab: Tab = {
            ...place,
            id,
            subject: block.subject?.binding === "bound" ? place.subject : null,
            preview,
        };
        const target = at ?? (block.dock === "middle" ? "middle" : { side: block.dock });
        this.commit({ arrangement: this.shown(addTab(this.state.arrangement, tab, target), alone) }, about);
        this.arrive(id, place);
        this.pruneViews();
        return id;
    }

    /**
     * Has a Tab show what the path stands for that led to it, where its block has several
     *
     * @param id the Tab
     * @param place where the path leads
     * @param place.path the path, if any
     */
    private arrive(id: string, { path }: Place) {
        if (path !== undefined) this.setView(id, ARRIVAL, { path } satisfies Arrival);
    }

    /**
     * Opens a building block for whatever is active, or for the deck or collection it should be
     * about, or focuses its Tab, moving it where a place is asked for. Where each Tab runs something
     * of its own, one that is running is left alone.
     *
     * @param blockId the building block
     * @param options whether as a preview, where, and for which deck or collection
     *
     * @returns the Tab's id
     */
    openBlock(blockId: string, options: OpenOptions = {}): string {
        const { subject: shows, parallel: idle } = this.blocks.get(blockId) ?? {};
        const subject = shows?.binding === "bound" ? (options.about ?? this.activeOf(shows.kinds)) : null;
        return this.open({ block: blockId, subject, params: {}, tail: "" }, { idle, ...options });
    }

    /**
     * Shows a Tab and makes it the active one
     *
     * @param id the Tab
     * @param alone whether to fold the sheet of a phone away for a Tab of the middle
     */
    focus(id: string, alone = false) {
        this.commit({ arrangement: this.shown(focusTab(this.state.arrangement, id), alone) });
    }

    /**
     * Folds the sheet of a phone away where the active Tab should show by itself
     *
     * @param arrangement the arrangement
     * @param alone whether it should
     *
     * @returns the arrangement, the same one where the active Tab lies in the sheet
     */
    private shown(arrangement: Arrangement, alone: boolean): Arrangement {
        const { focused, edges } = arrangement;
        if (!alone || focused === null || edges.bottom.tabs.includes(focused)) return arrangement;
        return collapseEdge(arrangement, "bottom");
    }

    /**
     * Collapses an edge, or folds the sheet of a phone away
     *
     * @param side the edge
     */
    collapse(side: Side) {
        this.commit({ arrangement: collapseEdge(this.state.arrangement, side) });
    }

    /**
     * Lays something over the Tabs of a phone, or takes it away
     *
     * @param overlay what, `null` for nothing
     */
    setOverlay(overlay: Overlay | null) {
        this.commit({ overlay });
    }

    /**
     * Goes back to where a number of layers lies over the full view of a phone
     *
     * @param layers how many stay: with one the sheet, or the view that fills the screen, without
     * any just the Tab
     */
    peel(layers: number) {
        const { arrangement } = this.state;
        const ended = arrangement.maximized === null ? arrangement : { ...arrangement, maximized: null };
        this.commit({
            overlay: null,
            arrangement: layers > 0 ? arrangement : collapseEdge(ended, "bottom"),
        });
    }

    /** @returns whether a single Tab shows at a time */
    get phone(): boolean {
        return this.options.phone === true;
    }

    /**
     * Turns a preview Tab into an ordinary one
     *
     * @param id the Tab
     */
    keep(id: string) {
        this.commit({ arrangement: keepTab(this.state.arrangement, id) });
    }

    /**
     * Closes Tabs, asking first where that would lose unsaved input
     *
     * @param ids the Tabs
     */
    close(ids: Array<string>) {
        const open = ids.filter((id) => id in this.state.arrangement.tabs);
        if (open.length === 0) return;
        this.guarded(open, () => {
            this.remember(open);
            for (const id of open) this.unsaved.delete(id);
            this.commit({ arrangement: closeTabs(this.state.arrangement, open) });
        });
    }

    /**
     * Moves a Tab to an edge or a group
     *
     * @param id the Tab
     * @param to where it goes
     */
    move(id: string, to: Destination) {
        const arrangement = moveTab(this.state.arrangement, id, to, this.newId());
        if (arrangement === this.state.arrangement) return;
        this.remember([]);
        this.commit({ arrangement });
    }

    /**
     * Changes the place of a Tab among those lying with it
     *
     * @param id the Tab
     * @param step how many places it goes, negative towards the beginning
     */
    shift(id: string, step: number) {
        const arrangement = shiftTab(this.state.arrangement, id, step);
        if (arrangement === this.state.arrangement) return;
        this.remember([]);
        this.commit({ arrangement });
    }

    /**
     * Opens a second Tab showing the same, with a view of its own that starts as a copy
     *
     * @param id the Tab
     *
     * @returns the new Tab's id, `null` for a Tab that is not open
     */
    duplicate(id: string): string | null {
        if (!(id in this.state.arrangement.tabs)) return null;
        const copy = this.newId();
        const view = this.views.get(id);
        if (view !== undefined) this.views.set(copy, structuredClone(view));
        this.commit({ arrangement: duplicateTab(this.state.arrangement, id, copy) });
        return copy;
    }

    /**
     * Lets the edge or group of a Tab fill the whole Workspace, or ends that. Working in a Tab
     * outside of it ends it as well.
     *
     * @param id the Tab
     */
    toggleMaximized(id: string) {
        this.commit({ arrangement: toggleMaximized(this.state.arrangement, id) });
    }

    /**
     * Collapses an edge or opens it again
     *
     * @param side the edge
     */
    toggle(side: Side) {
        this.commit({ arrangement: toggleEdge(this.state.arrangement, side) });
    }

    /**
     * Binds a following Tab to the deck or collection it shows
     *
     * @param id the Tab
     */
    bind(id: string) {
        const subject = this.subjectOf(id);
        if (subject !== null) this.commit({ arrangement: changeTab(this.state.arrangement, id, { subject }) });
    }

    /**
     * Lets a bound Tab follow the active deck or collection again
     *
     * @param id the Tab
     */
    follow(id: string) {
        const tab = this.state.arrangement.tabs[id];
        if (tab === undefined || this.blocks.get(tab.block)?.subject?.binding !== "following") return;
        if (this.keepsSubject(id)) this.setView(id, RUN, "watched" satisfies Run, true);
        const stays = sameThing(this.subjectOf(id), this.activeOf(this.blocks.get(tab.block)!.subject!.kinds));
        const tail = stays ? tab.tail : tailWithoutPath(tab.tail);
        this.commit({ arrangement: changeTab(this.state.arrangement, id, { subject: null, tail }) });
    }

    /**
     * Notes that something runs in a Tab that must not vanish from sight, e.g. a test game: a
     * following Tab then stays with its deck or collection when another one becomes active
     *
     * @param id the Tab
     */
    startRun(id: string) {
        if (!this.isRunning(id)) this.setView(id, RUN, "watched" satisfies Run);
        this.number(id);
    }

    /**
     * Gives a Tab the lowest number that no other one running for the same deck has, unless its own
     * is one
     *
     * @param id the Tab
     */
    private number(id: string) {
        const { arrangement } = this.state;
        const tab = arrangement.tabs[id];
        if (tab === undefined || this.blocks.get(tab.block)?.parallel !== true) return;
        const taken = Object.values(arrangement.tabs)
            .filter((other) => other.id !== id && other.block === tab.block && this.isRunning(other.id))
            .filter((other) => sameThing(this.subjectOf(other.id), this.subjectOf(id)))
            .map((other) => other.number);
        let number = tab.number ?? 1;
        if (taken.includes(number)) for (number = 1; taken.includes(number);) number += 1;
        this.commit({ arrangement: changeTab(arrangement, id, { number }) });
    }

    /**
     * Whether something runs in a Tab
     *
     * @param id the Tab
     *
     * @returns whether it was noted with {@link startRun} and is not over
     */
    isRunning(id: string): boolean {
        return this.view(id, RUN) !== undefined;
    }

    /**
     * Notes that nothing runs in a Tab any more; one that was only bound because of that follows again
     *
     * @param id the Tab
     */
    endRun(id: string) {
        const kept = this.keepsSubject(id);
        this.setView(id, RUN, undefined);
        this.commit({ arrangement: changeTab(this.state.arrangement, id, { number: undefined }) });
        if (kept) this.follow(id);
    }

    /**
     * Whether a Tab was bound because something runs in it
     *
     * @param id the Tab
     *
     * @returns whether it follows again once that is over
     */
    keepsSubject(id: string): boolean {
        return this.view(id, RUN) === ("kept" satisfies Run);
    }

    /**
     * Takes over an arrangement the user made by hand, by dragging or resizing
     *
     * @param arrangement the new arrangement
     * @param made what the user did
     * @param made.focus the Tab they touched, if any
     * @param made.moved whether Tabs moved, which can be undone
     */
    adopt(arrangement: Arrangement, made: { focus: string | null; moved: boolean }) {
        if (made.moved) this.remember([]);
        let next = arrangement;
        if (made.moved && made.focus !== null) next = keepTab(next, made.focus);
        if (made.focus !== null && isShown(next, made.focus)) next = focusTab(next, made.focus);
        this.commit({ arrangement: settleFocus(next) });
    }

    /** Undoes the latest close or move */
    undo() {
        const step = this.undoSteps.pop();
        if (step === undefined) return;
        const { before, made } = step;
        this.edgesOpened ||= step.edgesOpened;
        const closed = step.closed.filter((id) => !this.gone.has(id));
        let { arrangement } = this.state;
        if (made !== undefined) {
            const unsaved = Object.keys(made.tabs).filter((id) => this.isUnsaved(id));
            arrangement = withoutUntouched(arrangement, closeTabs(made, unsaved), before);
        }
        this.commit({ arrangement: restoreInto(arrangement, before, closed) });
        this.pruneViews();
    }

    /** Goes back to the first arrangement, asking first where that would lose unsaved input */
    reset() {
        const open = Object.keys(this.state.arrangement.tabs);
        this.guarded(open, () => {
            const made = firstArrangement(this.options.blocks, () => this.newId());
            this.remember(open, made);
            this.unsaved.clear();
            this.edgesOpened = false;
            this.commit({ arrangement: made });
        });
    }

    /**
     * Does something that ends the Workspace, asking first where that would lose unsaved input
     *
     * @param run ends it, e.g. logs out
     */
    leave(run: () => void) {
        this.guarded(Object.keys(this.state.arrangement.tabs), run);
    }

    /**
     * Remembers the arrangement as it is, for undo
     *
     * @param closed the Tabs the step is about to close
     * @param made the arrangement it is about to put in instead, if it does
     */
    private remember(closed: Array<string>, made?: Arrangement) {
        const step = { before: this.state.arrangement, edgesOpened: this.edgesOpened, closed, made };
        this.undoSteps = [...this.undoSteps, step].slice(-UNDO_LIMIT);
        this.pruneViews();
    }

    /** Forgets the views of Tabs that neither are open nor can come back */
    private pruneViews() {
        const kept = new Set(this.undoSteps.flatMap((step) => step.closed));
        for (const id of this.views.keys()) {
            if (!(id in this.state.arrangement.tabs) && !kept.has(id)) this.views.delete(id);
        }
    }

    /**
     * Runs something that closes Tabs, after a confirmation where one of them has unsaved input
     *
     * @param ids the Tabs it closes
     * @param run closes them
     */
    private guarded(ids: Array<string>, run: () => void) {
        const dirty = ids.filter((id) => this.isUnsaved(id));
        if (dirty.length === 0) {
            run();
            return;
        }
        this.confirmed = run;
        this.commit({ asking: dirty });
    }

    /**
     * Answers the question whether unsaved input may be lost
     *
     * @param discard whether it may
     */
    answer(discard: boolean) {
        const run = this.confirmed;
        this.confirmed = null;
        this.commit({ asking: null });
        if (discard) run?.();
    }

    /**
     * Notes whether an input of a Tab is unsaved, which also keeps a preview
     *
     * @param id the Tab
     * @param input names the input within the Tab
     * @param unsaved whether it is
     */
    setUnsaved(id: string, input: string, unsaved: boolean) {
        const inputs = this.unsaved.get(id) ?? new Set();
        const saved = !unsaved && inputs.delete(input);
        if (unsaved) inputs.add(input);
        this.unsaved.set(id, inputs);
        if (unsaved) this.keep(id);
        if (saved) this.emit();
    }

    /**
     * Whether a Tab has unsaved input
     *
     * @param id the Tab
     *
     * @returns whether it has
     */
    private isUnsaved(id: string): boolean {
        return (this.unsaved.get(id)?.size ?? 0) > 0;
    }

    /** @returns whether any open Tab has unsaved input */
    hasUnsaved(): boolean {
        return Object.keys(this.state.arrangement.tabs).some((id) => this.isUnsaved(id));
    }

    /**
     * Changes the part of a Tab's URL behind its block: a deeper path, the search, or both
     *
     * @param id the Tab
     * @param tail the new part
     */
    navigate(id: string, tail: string) {
        if (this.state.arrangement.tabs[id]?.tail === tail) return;
        this.commit({ arrangement: changeTab(this.state.arrangement, id, { tail }) });
    }

    /**
     * Returns to a Tab as it was at a point of the browser's history
     *
     * @param id the Tab
     * @param href the URL it had then
     */
    restore(id: string, href: string) {
        const tab = this.state.arrangement.tabs[id];
        if (tab === undefined) return;
        const place = this.resolve(href);
        let { arrangement } = this.state;
        let about: SubjectRef | null = null;
        const leaves =
            place?.subject != null &&
            this.follows(id) &&
            this.isRunning(id) &&
            !sameThing(place.subject, this.subjectOf(id));
        if (place !== null && place.block === tab.block && !leaves) {
            arrangement = changeTab(arrangement, id, { params: place.params, tail: place.tail, path: place.path });
            if (this.follows(id)) about = place.subject;
        }
        this.commit({ arrangement: focusTab(arrangement, id) }, about);
    }

    /**
     * Notes what is known about a deck or collection, which names its Tabs
     *
     * @param ref the deck or collection
     * @param info its name and the reader's role
     */
    describe(ref: SubjectRef, info: SubjectInfo) {
        const key = subjectKey(ref);
        const known = this.state.subjects[key];
        if (known?.name === info.name && known.role === (info.role ?? known.role)) return;
        this.commit({ subjects: { ...this.state.subjects, [key]: { ...known, ...info } } });
    }

    /**
     * The tags all cards Tabs of a deck or collection are narrowed to
     *
     * @param ref the deck or collection
     *
     * @returns the chosen tags, the same object until they change
     */
    tagFilterOf(ref: SubjectRef): TagFilter {
        return tagFilterOf(this.state.tagFilters, ref);
    }

    /**
     * Narrows the cards Tabs of a deck or collection to a tag as well, or takes it out of the filter
     *
     * @param ref the deck or collection
     * @param tag the tag, or `UNTAGGED` for the cards without one
     */
    toggleTagFilter(ref: SubjectRef, tag: string) {
        this.filterTags(ref, withTagToggled(this.state.tagFilters, ref, tag));
    }

    /**
     * Has the cards Tabs of a deck or collection show the cards of every tag again
     *
     * @param ref the deck or collection
     */
    clearTagFilter(ref: SubjectRef) {
        this.filterTags(ref, withoutTagFilters(this.state.tagFilters, [ref]));
    }

    /**
     * Changes a tag filter, and takes the Tabs it narrows back to their first page
     *
     * @param ref the deck or collection
     * @param tagFilters the filters then
     */
    private filterTags(ref: SubjectRef, tagFilters: TagFilters) {
        if (tagFilters === this.state.tagFilters) return;
        let { arrangement } = this.state;
        for (const { id, block, tail } of Object.values(arrangement.tabs)) {
            const first = this.blocks.get(block)?.firstPage?.(tail) ?? tail;
            if (first === tail || !sameThing(this.subjectOf(id), ref)) continue;
            arrangement = changeTab(arrangement, id, { tail: first });
        }
        this.commit({ tagFilters, arrangement });
    }

    /**
     * Drops the bound Tabs of decks and collections that are deleted or no longer accessible
     *
     * @param refs the decks and collections
     * @param quiet leaves the notice out, where the reader deleted them just now
     */
    dropSubjects(refs: Array<SubjectRef>, quiet = false) {
        const keys = new Set(refs.map(subjectKey));
        const isGone = (ref: SubjectRef | null) => ref !== null && keys.has(subjectKey(ref));
        const known = [this.state.arrangement, ...this.undoSteps.map((step) => step.before)];
        for (const arrangement of known) {
            for (const tab of Object.values(arrangement.tabs)) if (isGone(tab.subject)) this.gone.add(tab.id);
        }
        const dropped = Object.values(this.state.arrangement.tabs).filter((tab) => this.gone.has(tab.id));
        this.commit({ tagFilters: withoutTagFilters(this.state.tagFilters, refs) });
        const { actives } = this.state;
        if (isGone(actives.deck) || isGone(actives.collection)) {
            this.commit({
                actives: {
                    deck: isGone(actives.deck) ? null : actives.deck,
                    collection: isGone(actives.collection) ? null : actives.collection,
                    last: actives.last !== null && isGone(actives[actives.last]) ? null : actives.last,
                },
            });
        }
        const names = new Set(dropped.map((tab) => this.state.subjects[subjectKey(tab.subject!)]?.name ?? null));
        this.drop(
            dropped.map((tab) => tab.id),
            [...names],
            quiet,
        );
        for (const listener of [...this.goneListeners]) listener(refs);
    }

    /**
     * Drops a Tab whose thing is deleted or no longer accessible
     *
     * @param id the Tab
     */
    dropTab(id: string) {
        const tab = this.state.arrangement.tabs[id];
        if (tab === undefined) return;
        if (tab.subject !== null) {
            this.dropSubjects([tab.subject]);
            return;
        }
        this.gone.add(id);
        this.drop([id], [null]);
    }

    /**
     * Removes Tabs for good and says so
     *
     * @param ids the Tabs
     * @param names what is gone
     * @param quiet leaves the notice out
     */
    private drop(ids: Array<string>, names: Array<string | null>, quiet = false) {
        if (ids.length === 0) return;
        for (const id of ids) this.unsaved.delete(id);
        this.commit({ arrangement: closeTabs(this.state.arrangement, ids) });
        this.pruneViews();
        if (!quiet) this.options.notify({ kind: "dropped", names });
    }

    /**
     * Lays a Classic page over the Workspace, or takes it away
     *
     * @param href the page's URL, `null` for none
     */
    setCover(href: string | null) {
        this.commit({ cover: href });
    }

    /**
     * What a Tab keeps about its view
     *
     * @param id the Tab
     * @param key names the value within the Tab
     *
     * @returns the value, `undefined` where nothing was kept
     */
    view(id: string, key: string): unknown {
        return this.views.get(id)?.[key];
    }

    /**
     * Keeps something about a Tab's view: it survives a reload and is copied to a duplicate
     *
     * @param id the Tab
     * @param key names the value within the Tab
     * @param value the value, which has to survive JSON
     * @param quiet leaves the listeners alone, for values nothing renders from
     */
    setView(id: string, key: string, value: unknown, quiet = false) {
        if (Object.is(this.view(id, key), value)) return;
        this.views.set(id, { ...this.views.get(id), [key]: value });
        this.saveSoon();
        if (!quiet) this.emit();
    }

    /**
     * What a Tab keeps about its picked card
     *
     * @param id the Tab
     *
     * @returns the card and its rank, `undefined` where none is picked
     */
    private pickOf(id: string): Pick | undefined {
        return this.view(id, PICKED) as Pick | undefined;
    }

    /** @returns a rank above those of all picked cards */
    private nextRank(): number {
        return Math.max(0, ...[...this.views.keys()].map((id) => this.pickOf(id)?.rank ?? 0)) + 1;
    }

    /**
     * Picks a card in a Tab, which the Tabs that show the picked card then show
     *
     * @param id the Tab it is picked in
     * @param card the card, `null` for none
     */
    pick(id: string, card: PickedCard | null) {
        this.setView(id, PICKED, card === null ? undefined : { card, rank: this.nextRank() });
    }

    /**
     * The picked card a Tab shows: of its deck or collection, and of the Tab that was worked in last
     *
     * @param id the Tab that shows it
     *
     * @returns the card, the same object until another one is picked, `null` for none
     */
    pickedFor(id: string): PickedCard | null {
        const own = this.subjectOf(id);
        const following = this.follows(id);
        let latest: Pick | undefined;
        for (const other of Object.keys(this.state.arrangement.tabs)) {
            const pick = this.pickOf(other);
            if (pick === undefined || pick.rank <= (latest?.rank ?? 0)) continue;
            const subject = this.subjectOf(other);
            if (own === null || sameSubject(subject, own) || (following && subject === null)) latest = pick;
        }
        return latest?.card ?? null;
    }

    /**
     * Whether the user can see what a pick in a Tab changes
     *
     * @param id the Tab the card is picked in
     * @param block the building block that shows picked cards
     *
     * @returns whether one of its Tabs is on show and shows the picks of this Tab
     */
    showsPick(id: string, block: string): boolean {
        return this.pickTabs(id, block).some((tab) => isShown(this.state.arrangement, tab));
    }

    /**
     * Brings a Tab that shows what is picked in a Tab into view, opening one where there is none. The
     * Tab the card is picked in stays the active one, unless the other one lies over it.
     *
     * @param id the Tab the card is picked in
     * @param block the building block that shows picked cards
     */
    revealPick(id: string, block: string) {
        if (this.showsPick(id, block)) return;
        this.openBlock(block, { about: this.subjectOf(id) });
        if (isShown(this.state.arrangement, id)) this.focus(id);
    }

    /**
     * The Tabs of a building block that show what is picked in a Tab, whether or not they are on show
     *
     * @param id the Tab the card is picked in
     * @param block the building block that shows picked cards
     *
     * @returns their ids
     */
    private pickTabs(id: string, block: string): Array<string> {
        const subject = this.subjectOf(id);
        return Object.values(this.state.arrangement.tabs)
            .filter((tab) => {
                if (tab.block !== block) return false;
                const own = this.subjectOf(tab.id);
                return own === null || sameSubject(subject, own) || (subject === null && this.follows(tab.id));
            })
            .map((tab) => tab.id);
    }

    /**
     * Moves the Tabs of a deck or collection to where the reader reads it from now on, e.g. after
     * their role on a deck changed
     *
     * @param from the deck or collection as the Tabs have it
     * @param to the same one in another area
     */
    relocate(from: SubjectRef, to: SubjectRef) {
        const moved = (ref: SubjectRef | null) => (sameSubject(ref, from) ? to : ref);
        const { actives, subjects } = this.state;
        let { arrangement } = this.state;
        for (const tab of Object.values(arrangement.tabs)) {
            if (sameSubject(tab.subject, from)) arrangement = changeTab(arrangement, tab.id, { subject: to });
        }
        const info = subjects[subjectKey(from)];
        this.commit({
            arrangement,
            actives: { ...actives, deck: moved(actives.deck), collection: moved(actives.collection) },
            subjects: info === undefined ? subjects : { ...subjects, [subjectKey(to)]: info },
        });
    }

    /**
     * Where a Tab lies
     *
     * @param id the Tab
     *
     * @returns its edge or group, `null` for a Tab that is not open
     */
    containerOf(id: string): Container | null {
        return containerOf(this.state.arrangement, id);
    }
}
