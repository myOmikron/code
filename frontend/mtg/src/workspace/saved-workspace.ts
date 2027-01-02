/** The Workspace as it is kept in `localStorage`, and what a first start looks like */

import type { DeckRole } from "src/api/generated";
import { saveChoice } from "src/utils/stored-choice";
import {
    addTab,
    closeTabs,
    collapseEdge,
    emptyArrangement,
    focusTab,
    groupsOf,
    mergeTabs,
    selectedIn,
    settleFocus,
    SIDES,
} from "src/workspace/arrangement";
import type { Arrangement, Container, Edge, Group, Side, Split, Tab } from "src/workspace/arrangement";
import type { BlockAddress } from "src/workspace/places";
import type { SubjectKind, SubjectRef } from "src/workspace/subjects";

/** The kind of window an arrangement is made for; each has its own */
export type FormFactor = "desktop" | "phone";

/** The Active deck, the active collection, and which of the two came last */
export type Actives = {
    /** The Active deck */
    deck: SubjectRef | null;
    /** The active collection */
    collection: SubjectRef | null;
    /** The kind that was active last */
    last: SubjectKind | null;
};

/** What is known about a deck or collection without loading it */
export type SubjectInfo = {
    /** What it is called */
    name: string;
    /** The reader's role on a deck */
    role?: DeckRole;
};

/** The view state of one Tab: its filters, its scroll position and whatever else it keeps */
export type TabView = Record<string, unknown>;

/** Everything that is stored */
export type SavedWorkspace = {
    /** The version of this shape */
    version: 1;
    /** Where the Tabs lie */
    arrangement: Arrangement;
    /** The Active deck and the active collection */
    actives: Actives;
    /** Whether the right and bottom edges have opened by themselves, which they do once */
    edgesOpened: boolean;
    /** The building blocks that joined the arrangement by themselves, which each does once */
    joined: Array<string>;
    /** What is known about the decks and collections of the Tabs, by {@link "src/workspace/subjects".subjectKey} */
    subjects: Record<string, SubjectInfo>;
    /** The view state of the Tabs, by Tab */
    views: Record<string, TabView>;
};

/** The part of a building block stored Tabs are read with */
export type StoredBlock = BlockAddress & {
    /** The building blocks of before that it took the place of: their stored Tabs become one of its own */
    replaces?: Array<string>;
};

/** The part of a building block the first arrangement is made of */
export type StartingBlock = StoredBlock & {
    /** Its rank among the blocks */
    order: number;
    /** Where it lies on the first start, left out for a block that is not open then */
    start?: Side | "middle";
    /** Its rank among the blocks that start in the same place, where that is not its rank among all; the first is in front */
    startOrder?: number;
    /** Whether it is put in front of the edge it starts in once, in an arrangement stored before there was the block */
    joins?: boolean;
};

const STORAGE_PREFIX = "mtg.workspace.v1";

/**
 * Where the Workspace of one Account is stored on this device
 *
 * @param accountUuid the Account
 * @param formFactor the kind of window
 *
 * @returns the key
 */
export function storageKey(accountUuid: string, formFactor: FormFactor): string {
    return `${STORAGE_PREFIX}.${formFactor}.${accountUuid}`;
}

/**
 * The arrangement of a first start, and of "Reset all Tabs to default": what lies right and at the bottom is about a
 * deck or collection, so these edges are collapsed until there is one
 *
 * @param blocks the building blocks there are
 * @param newId names the Tab of a block
 *
 * @returns the arrangement, working in the middle
 */
export function firstArrangement(
    blocks: Array<StartingBlock>,
    newId: (block: string) => string = (block) => `start-${block}`,
): Arrangement {
    let result = emptyArrangement();
    const starting = blocks
        .filter((block) => block.start !== undefined)
        .sort((a, b) => (a.startOrder ?? a.order) - (b.startOrder ?? b.order));
    for (const block of starting) {
        const tab: Tab = {
            id: newId(block.id),
            block: block.id,
            subject: null,
            params: {},
            tail: "",
            preview: false,
        };
        result = addTab(result, tab, block.start === "middle" ? "middle" : { side: block.start! });
    }
    for (const side of SIDES) {
        const [first] = result.edges[side].tabs;
        if (first !== undefined) result = focusTab(result, first);
        if (side !== "left") result = collapseEdge(result, side);
    }
    const [middle] = groupsOf(result)[0].tabs;
    return middle === undefined ? result : focusTab(result, middle);
}

/**
 * Puts the building blocks that are new since an arrangement was stored in front of the edge they start
 * in. That opens the edge, unless the edges are still to open with the first deck or collection, or the
 * other side edge takes the only room there is. What the user works in stays the same.
 *
 * @param saved the Workspace as it was stored
 * @param saved.arrangement where its Tabs lie
 * @param saved.edgesOpened whether its edges have opened by themselves
 * @param saved.joined the building blocks that joined it before
 * @param blocks the building blocks there are
 * @param newId names the Tab of a block
 * @param cramped whether there is only room for one side edge
 *
 * @returns the arrangement, the same one where nothing is new
 */
export function withJoining(
    { arrangement, edgesOpened, joined }: SavedWorkspace,
    blocks: Array<StartingBlock>,
    newId: () => string,
    cramped: boolean,
): Arrangement {
    return blocks.reduce((result, { id: block, start, joins }) => {
        if (joins !== true || start === undefined || start === "middle" || joined.includes(block)) return result;
        if (Object.values(result.tabs).some((tab) => tab.block === block)) return result;
        const id = newId();
        const edge = result.edges[start];
        const other = start === "left" ? "right" : "left";
        const room = !cramped || start === "bottom" || result.edges[other].selected === null;
        return settleFocus({
            ...result,
            tabs: { ...result.tabs, [id]: { id, block, subject: null, params: {}, tail: "", preview: false } },
            edges: {
                ...result.edges,
                [start]: {
                    ...edge,
                    tabs: [id, ...edge.tabs],
                    selected: edgesOpened && room ? id : edge.selected,
                    recent: id,
                },
            },
        });
    }, arrangement);
}

/**
 * Whether a parsed value is an object one can look into
 *
 * @param value the value
 *
 * @returns whether it is one
 */
function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Reads a stored value or gives up on the whole
 *
 * @param value the value
 *
 * @returns it as an object
 */
function record(value: unknown): Record<string, unknown> {
    if (!isRecord(value)) throw new TypeError("not an object");
    return value;
}

/**
 * Reads a string or gives up on the whole
 *
 * @param value the value
 *
 * @returns the string
 */
function text(value: unknown): string {
    if (typeof value !== "string") throw new TypeError("not a string");
    return value;
}

/**
 * Reads a positive number
 *
 * @param value the value
 * @param fallback what it is where it is none
 *
 * @returns the number
 */
function positive(value: unknown, fallback: number): number {
    return typeof value === "number" && Number.isFinite(value) && value > 0 ? value : fallback;
}

/**
 * Reads a deck or collection
 *
 * @param value the value
 *
 * @returns the reference, `null` for none
 */
function readSubject(value: unknown): SubjectRef | null {
    if (value === null || value === undefined) return null;
    const { kind, area, id } = record(value);
    const areas = ["own", "collaborating", "public", "shared"];
    if ((kind !== "deck" && kind !== "collection") || !areas.includes(text(area))) throw new TypeError("no subject");
    return { kind, area: area as SubjectRef["area"], id: text(id) };
}

/**
 * Reads an edge or group
 *
 * @param value the value
 *
 * @returns the edge or group, which need not exist, `null` for none
 */
function readContainer(value: unknown): Container | null {
    if (!isRecord(value)) return null;
    const side = SIDES.find((entry) => entry === value.side);
    if (side !== undefined) return { side };
    return typeof value.group === "string" ? { group: value.group } : null;
}

/**
 * Reads the arrangement, dropping references to Tabs that are not there
 *
 * @param value the stored arrangement
 *
 * @returns the arrangement
 */
function readArrangement(value: unknown): Arrangement {
    const stored = record(value);
    const tabs: Record<string, Tab> = {};
    for (const [id, entry] of Object.entries(record(stored.tabs))) {
        const tab = record(entry);
        const params = record(tab.params);
        tabs[id] = {
            id,
            block: text(tab.block),
            subject: readSubject(tab.subject),
            params: Object.fromEntries(Object.entries(params).map(([name, param]) => [name, text(param)])),
            tail: text(tab.tail),
            preview: tab.preview === true,
        };
        if (Number.isInteger(tab.number)) tabs[id].number = tab.number as number;
        if (typeof tab.path === "string") tabs[id].path = tab.path;
    }

    const placed = new Set<string>();
    const readTabs = (list: unknown): Array<string> => {
        if (!Array.isArray(list)) throw new TypeError("not a list");
        return list.filter((id): id is string => {
            if (typeof id !== "string" || !(id in tabs) || placed.has(id)) return false;
            placed.add(id);
            return true;
        });
    };
    const oneOf = (id: unknown, list: Array<string>) => list.find((entry) => entry === id) ?? null;

    const empty = emptyArrangement();
    const storedEdges = record(stored.edges);
    const readEdge = (side: Side): Edge => {
        const edge = record(storedEdges[side]);
        const list = readTabs(edge.tabs);
        return {
            tabs: list,
            selected: oneOf(edge.selected, list),
            recent: oneOf(edge.recent, list),
            size: positive(edge.size, empty.edges[side].size),
        };
    };
    const edges = { left: readEdge("left"), right: readEdge("right"), bottom: readEdge("bottom") };

    const readNode = (entry: unknown): Group | Split => {
        const node = record(entry);
        const id = text(node.id);
        const weight = positive(node.weight, 100);
        if (node.kind === "group") {
            const list = readTabs(node.tabs);
            return { kind: "group", id, weight, tabs: list, selected: oneOf(node.selected, list) ?? list[0] ?? null };
        }
        if (!Array.isArray(node.children)) throw new TypeError("not a split");
        return { kind: "split", id, weight, children: node.children.map(readNode) };
    };
    const middle = readNode(stored.middle);
    if (middle.kind !== "split") throw new TypeError("not a split");
    const result: Arrangement = {
        tabs: Object.fromEntries(Object.entries(tabs).filter(([id]) => placed.has(id))),
        edges,
        middle,
        recentGroup: typeof stored.recentGroup === "string" ? stored.recentGroup : null,
        maximized: null,
        focused: typeof stored.focused === "string" ? stored.focused : null,
    };
    if (groupsOf(result).length === 0) throw new TypeError("no group");
    const maximized = readContainer(stored.maximized);
    if (maximized !== null && selectedIn(result, maximized) !== null) result.maximized = maximized;
    return settleFocus(result);
}

/**
 * Turns the Tabs of blocks that were replaced into one of the block that took their place. The first
 * in reading order stays where it is, the others close, as do further Tabs of the new block.
 *
 * @param arrangement the arrangement as it was stored
 * @param blocks the building blocks there are
 *
 * @returns the arrangement, the same one where nothing was replaced
 */
function withReplaced(arrangement: Arrangement, blocks: Array<StoredBlock>): Arrangement {
    return blocks.reduce((result, { id: block, replaces = [] }) => {
        const { left, right, bottom } = result.edges;
        const order = [left, ...groupsOf(result), right, bottom].flatMap(({ tabs }) => tabs);
        if (!order.some((id) => replaces.includes(result.tabs[id].block))) return result;
        const [first, ...others] = order.filter((id) => [block, ...replaces].includes(result.tabs[id].block));
        const merged = mergeTabs(result, first, others);
        if (result.tabs[first].block === block) return merged;
        const tab: Tab = { id: first, block, subject: null, params: {}, tail: "", preview: false };
        return { ...merged, tabs: { ...merged.tabs, [first]: tab } };
    }, arrangement);
}

/**
 * Reads what was stored. One from before the edges opened by themselves counts as if they had: its
 * edges are as the reader left them.
 *
 * @param raw the stored text, `null` where there is none
 * @param blocks the building blocks there are
 *
 * @returns the Workspace with Tabs of replaced blocks as those of the new one and without Tabs of unknown blocks, `null` where nothing usable is stored
 */
export function parseWorkspace(raw: string | null, blocks: Array<StoredBlock>): SavedWorkspace | null {
    if (raw === null) return null;
    try {
        const stored = record(JSON.parse(raw));
        if (stored.version !== 1) return null;
        const arrangement = withReplaced(readArrangement(stored.arrangement), blocks);
        const unknown = Object.values(arrangement.tabs)
            .filter((tab) => !blocks.some((block) => block.id === tab.block))
            .map((tab) => tab.id);
        const actives = record(stored.actives);
        const subjects: Record<string, SubjectInfo> = {};
        for (const [key, value] of Object.entries(record(stored.subjects))) {
            const info = record(value);
            subjects[key] = { name: text(info.name) };
            if (typeof info.role === "string") subjects[key].role = info.role as DeckRole;
        }
        const views: Record<string, TabView> = {};
        for (const [id, view] of Object.entries(record(stored.views))) if (isRecord(view)) views[id] = view;
        return {
            version: 1,
            arrangement: closeTabs(arrangement, unknown),
            actives: {
                deck: readSubject(actives.deck),
                collection: readSubject(actives.collection),
                last: actives.last === "deck" || actives.last === "collection" ? actives.last : null,
            },
            edgesOpened: stored.edgesOpened !== false,
            joined: Array.isArray(stored.joined) ? stored.joined.filter((id) => typeof id === "string") : [],
            subjects,
            views,
        };
    } catch {
        return null;
    }
}

/**
 * Loads the Workspace of one Account from this device
 *
 * @param key where it is stored
 * @param blocks the building blocks there are
 *
 * @returns the Workspace, `null` on a first start
 */
export function loadWorkspace(key: string, blocks: Array<StoredBlock>): SavedWorkspace | null {
    try {
        return parseWorkspace(localStorage.getItem(key), blocks);
    } catch {
        return null;
    }
}

/**
 * Stores the Workspace of one Account on this device, or nothing where storage is blocked
 *
 * @param key where it is stored
 * @param saved the Workspace
 */
export function saveWorkspace(key: string, saved: SavedWorkspace): void {
    saveChoice(key, JSON.stringify(saved));
}
