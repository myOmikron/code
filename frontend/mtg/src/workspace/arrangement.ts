/**
 * Where the Tabs of the Workspace lie, as plain data.
 *
 * Every function returns a new arrangement and shares the parts it did not touch, so that
 * `===` on `edges` and `middle` tells whether anything has moved. Nothing here knows the
 * docking library.
 */

import type { Place } from "src/workspace/places";

/** One Tab */
export type Tab = Place & {
    /** Identifies the Tab for as long as it is open */
    id: string;
    /** Whether the next preview replaces it */
    preview: boolean;
    /** Tells it apart from the other Tabs in which the same runs for the same deck; left out while nothing runs */
    number?: number;
};

/** An edge Tabs can be docked at */
export type Side = "left" | "right" | "bottom";

/** Every edge */
export const SIDES: ReadonlyArray<Side> = ["left", "right", "bottom"];

/** The Tabs at one edge of the Workspace */
export type Edge = {
    /** The Tabs, in order */
    tabs: Array<string>;
    /** The one on show, `null` while the edge is collapsed */
    selected: string | null;
    /** The one on show before the edge was collapsed */
    recent: string | null;
    /** The width or height of the open edge, in pixels */
    size: number;
};

/** A Tab group in the middle */
export type Group = {
    /** Tells it apart from a split */
    kind: "group";
    /** Identifies the group */
    id: string;
    /** Its share of the split it lies in */
    weight: number;
    /** The Tabs, in order */
    tabs: Array<string>;
    /** The one on show, `null` for an empty group */
    selected: string | null;
};

/** Groups beside or below each other; the outermost lies side by side, and every level turns */
export type Split = {
    /** Tells it apart from a group */
    kind: "split";
    /** Identifies the split */
    id: string;
    /** Its share of the split it lies in */
    weight: number;
    /** What it holds */
    children: Array<Group | Split>;
};

/** The whole arrangement */
export type Arrangement = {
    /** Every open Tab by its id */
    tabs: Record<string, Tab>;
    /** The three edges */
    edges: Record<Side, Edge>;
    /** The middle */
    middle: Split;
    /** The group of the middle that was used last */
    recentGroup: string | null;
    /** The edge or group that fills the whole Workspace, if any; everything else keeps its place behind it */
    maximized: Container | null;
    /** The Tab the user works in: the active Tab */
    focused: string | null;
};

/** What holds a Tab */
export type Container = { side: Side } | { group: string };

/** On which side of something a new group opens */
export type SplitSide = "left" | "right" | "top" | "bottom";

/**
 * Where a Tab can go: an edge, a group, a new group on one side of a group, or a new group on one
 * side of the whole middle
 */
export type Destination = { side: Side } | { group: string; split?: SplitSide } | { outer: SplitSide };

/** The width or height an edge opens with at first, in pixels */
const EDGE_SIZES: Record<Side, number> = { left: 280, right: 320, bottom: 260 };

/** The weight of a group nothing is known about */
const FULL_WEIGHT = 100;

/**
 * An arrangement without any Tab
 *
 * @returns three collapsed edges and one empty group
 */
export function emptyArrangement(): Arrangement {
    const edge = (side: Side): Edge => ({ tabs: [], selected: null, recent: null, size: EDGE_SIZES[side] });
    return {
        tabs: {},
        edges: { left: edge("left"), right: edge("right"), bottom: edge("bottom") },
        middle: {
            kind: "split",
            id: "middle",
            weight: FULL_WEIGHT,
            children: [{ kind: "group", id: "main", weight: FULL_WEIGHT, tabs: [], selected: null }],
        },
        recentGroup: "main",
        maximized: null,
        focused: null,
    };
}

/**
 * Every Tab group of the middle, in reading order
 *
 * @param arrangement the arrangement
 *
 * @returns the groups
 */
export function groupsOf(arrangement: Arrangement): Array<Group> {
    const walk = (node: Group | Split): Array<Group> =>
        node.kind === "group" ? [node] : node.children.flatMap((child) => walk(child));
    return walk(arrangement.middle);
}

/**
 * Where a Tab lies
 *
 * @param arrangement the arrangement
 * @param id the Tab
 *
 * @returns its edge or group, `null` for a Tab that is not open
 */
export function containerOf(arrangement: Arrangement, id: string): Container | null {
    const side = SIDES.find((entry) => arrangement.edges[entry].tabs.includes(id));
    if (side !== undefined) return { side };
    const group = groupsOf(arrangement).find((entry) => entry.tabs.includes(id));
    return group === undefined ? null : { group: group.id };
}

/**
 * The Tabs lying together in one place
 *
 * @param arrangement the arrangement
 * @param container the edge or group
 *
 * @returns their ids, in order
 */
export function tabsIn(arrangement: Arrangement, container: Container): Array<string> {
    if ("side" in container) return arrangement.edges[container.side].tabs;
    return groupsOf(arrangement).find((group) => group.id === container.group)?.tabs ?? [];
}

/**
 * The Tab an edge or group has in front
 *
 * @param arrangement the arrangement
 * @param container the edge or group
 *
 * @returns the Tab, `null` for a collapsed edge, an empty group and one that is not there
 */
export function selectedIn(arrangement: Arrangement, container: Container): string | null {
    if ("side" in container) return arrangement.edges[container.side].selected;
    return groupsOf(arrangement).find((group) => group.id === container.group)?.selected ?? null;
}

/**
 * Whether two places are the same edge or group
 *
 * @param a the one
 * @param b the other
 *
 * @returns whether they are
 */
export function sameContainer(a: Container | null, b: Container | null): boolean {
    if (a === null || b === null) return a === b;
    return "side" in a ? "side" in b && a.side === b.side : "group" in b && a.group === b.group;
}

/**
 * The group new Tabs of the middle go to
 *
 * @param arrangement the arrangement
 *
 * @returns the group used last, or the first one
 */
export function middleGroup(arrangement: Arrangement): Group {
    const groups = groupsOf(arrangement);
    return groups.find((group) => group.id === arrangement.recentGroup) ?? groups[0];
}

/**
 * An edge or group that exists
 *
 * @param arrangement the arrangement
 * @param at the edge or group asked for, `middle` for the group used last
 *
 * @returns that one, or the group used last where the group is gone
 */
function existing(arrangement: Arrangement, at: Container | "middle"): Container {
    if (at !== "middle" && ("side" in at || groupsOf(arrangement).some((group) => group.id === at.group))) return at;
    return { group: middleGroup(arrangement).id };
}

/**
 * Whether a Tab is on show, i.e. neither behind another one or a maximized group nor on a collapsed edge
 *
 * @param arrangement the arrangement
 * @param id the Tab
 *
 * @returns whether it can be seen
 */
export function isShown(arrangement: Arrangement, id: string): boolean {
    if (arrangement.maximized !== null) return selectedIn(arrangement, arrangement.maximized) === id;
    return (
        SIDES.some((side) => arrangement.edges[side].selected === id) ||
        groupsOf(arrangement).some((group) => group.selected === id)
    );
}

/**
 * Changes one group of the middle, sharing every split it does not lie in
 *
 * @param arrangement the arrangement
 * @param id the group
 * @param change makes the new group from the old one
 *
 * @returns the arrangement with the group changed
 */
function withGroup(arrangement: Arrangement, id: string, change: (group: Group) => Group): Arrangement {
    const walk = (node: Group | Split): Group | Split => {
        if (node.kind === "group") return node.id === id ? change(node) : node;
        const children = node.children.map(walk);
        return children.every((child, index) => child === node.children[index]) ? node : { ...node, children };
    };
    const middle = walk(arrangement.middle) as Split;
    return middle === arrangement.middle ? arrangement : { ...arrangement, middle };
}

/**
 * Changes the Tabs of an edge or a group
 *
 * @param arrangement the arrangement
 * @param container the edge or group
 * @param tabs its Tabs from now on
 * @param selected the one on show
 *
 * @returns the changed arrangement
 */
function withTabs(
    arrangement: Arrangement,
    container: Container,
    tabs: Array<string>,
    selected: string | null,
): Arrangement {
    if ("group" in container) return withGroup(arrangement, container.group, (group) => ({ ...group, tabs, selected }));
    const edge = arrangement.edges[container.side];
    const recent = selected ?? edge.selected ?? edge.recent;
    return {
        ...arrangement,
        edges: {
            ...arrangement.edges,
            [container.side]: {
                ...edge,
                tabs,
                selected,
                recent: recent !== null && tabs.includes(recent) ? recent : null,
            },
        },
    };
}

/**
 * Removes empty groups and splits that hold only one thing
 *
 * @param arrangement the arrangement
 *
 * @returns the arrangement with at least one group, which may be empty
 */
function tidy(arrangement: Arrangement): Arrangement {
    const walk = (split: Split): Array<Group | Split> =>
        split.children.flatMap((child): Array<Group | Split> => {
            if (child.kind === "group") return child.tabs.length === 0 ? [] : [child];
            const children = walk(child);
            if (children.length === 0) return [];
            if (children.length > 1) {
                const same =
                    children.length === child.children.length &&
                    children.every((entry, index) => entry === child.children[index]);
                return [same ? child : { ...child, children }];
            }
            const [only] = children;
            if (only.kind === "group") return [{ ...only, weight: child.weight }];
            const sum = only.children.reduce((total, entry) => total + entry.weight, 0) || 1;
            return only.children.map((entry) => ({ ...entry, weight: (entry.weight / sum) * child.weight }));
        });
    const children = walk(arrangement.middle);
    const kept = children.length === 0 ? [{ ...groupsOf(arrangement)[0], weight: FULL_WEIGHT }] : children;
    const same =
        kept.length === arrangement.middle.children.length &&
        kept.every((child, index) => child === arrangement.middle.children[index]);
    const tidied =
        same || (children.length === 0 && arrangement.middle.children.length === 1 && isEmptyMain(arrangement))
            ? arrangement
            : { ...arrangement, middle: { ...arrangement.middle, children: kept } };
    const groups = groupsOf(tidied);
    const { maximized } = tidied;
    return {
        ...tidied,
        recentGroup: groups.some((group) => group.id === tidied.recentGroup) ? tidied.recentGroup : groups[0].id,
        maximized: maximized !== null && selectedIn(tidied, maximized) !== null ? maximized : null,
    };
}

/**
 * Whether the middle is one empty group already
 *
 * @param arrangement the arrangement
 *
 * @returns whether there is nothing left to tidy
 */
function isEmptyMain(arrangement: Arrangement): boolean {
    const [child] = arrangement.middle.children;
    return child.kind === "group" && child.tabs.length === 0;
}

/**
 * Makes sure the active Tab is one that can be seen
 *
 * @param arrangement the arrangement
 *
 * @returns the arrangement, working in the middle where the active Tab is gone or hidden
 */
export function settleFocus(arrangement: Arrangement): Arrangement {
    if (arrangement.focused !== null && isShown(arrangement, arrangement.focused)) return arrangement;
    const focused =
        (arrangement.maximized === null ? null : selectedIn(arrangement, arrangement.maximized)) ??
        middleGroup(arrangement).selected ??
        SIDES.map((side) => arrangement.edges[side].selected).find((id) => id !== null) ??
        null;
    return focused === arrangement.focused ? arrangement : { ...arrangement, focused };
}

/**
 * Takes Tabs out of where they lie, without forgetting them
 *
 * @param arrangement the arrangement
 * @param ids the Tabs
 *
 * @returns the arrangement without them, not tidied yet
 */
function takeOut(arrangement: Arrangement, ids: Array<string>): Arrangement {
    let result = arrangement;
    const containers: Array<Container> = [
        ...SIDES.map((side) => ({ side })),
        ...groupsOf(arrangement).map((group) => ({ group: group.id })),
    ];
    for (const container of containers) {
        const tabs = tabsIn(result, container);
        const left = tabs.filter((id) => !ids.includes(id));
        if (left.length === tabs.length) continue;
        const selected = selectedIn(result, container);
        const next =
            selected === null || left.includes(selected)
                ? selected
                : (left[
                      Math.min(
                          tabs.slice(0, tabs.indexOf(selected)).filter((id) => left.includes(id)).length,
                          left.length - 1,
                      )
                  ] ?? null);
        result = withTabs(result, container, left, next);
    }
    return result;
}

/**
 * Shows a Tab and works in it, opening its edge where that is collapsed and ending what is
 * maximized where the Tab lies elsewhere
 *
 * @param arrangement the arrangement
 * @param id the Tab
 *
 * @returns the arrangement, the same one where nothing changes
 */
export function focusTab(arrangement: Arrangement, id: string): Arrangement {
    const container = containerOf(arrangement, id);
    if (container === null) return arrangement;
    let result =
        selectedIn(arrangement, container) === id
            ? arrangement
            : withTabs(arrangement, container, tabsIn(arrangement, container), id);
    if ("group" in container && result.recentGroup !== container.group) {
        result = { ...result, recentGroup: container.group };
    }
    if (result.maximized !== null && !sameContainer(result.maximized, container)) {
        result = { ...result, maximized: null };
    }
    return result.focused === id ? result : { ...result, focused: id };
}

/**
 * Opens a Tab and works in it; a preview Tab takes the place of the previous preview Tab
 *
 * @param arrangement the arrangement
 * @param tab the new Tab
 * @param at the edge or group it goes to, `middle` for the group used last
 * @param index its position there, at the end by default
 *
 * @returns the arrangement with the Tab
 */
export function addTab(arrangement: Arrangement, tab: Tab, at: Container | "middle", index?: number): Arrangement {
    const replaced = tab.preview ? Object.values(arrangement.tabs).find((entry) => entry.preview) : undefined;
    const container = replaced !== undefined ? containerOf(arrangement, replaced.id)! : existing(arrangement, at);
    const tabs = tabsIn(arrangement, container);
    const position = replaced !== undefined ? tabs.indexOf(replaced.id) : (index ?? tabs.length);
    const known = { ...arrangement.tabs, [tab.id]: tab };
    if (replaced !== undefined) delete known[replaced.id];
    const next = tabs.filter((id) => id !== replaced?.id);
    next.splice(position, 0, tab.id);
    return focusTab(withTabs({ ...arrangement, tabs: known }, container, next, tab.id), tab.id);
}

/**
 * Closes Tabs
 *
 * @param arrangement the arrangement
 * @param ids the Tabs
 *
 * @returns the arrangement without them, working in a neighbour where the active Tab was closed
 */
export function closeTabs(arrangement: Arrangement, ids: Array<string>): Arrangement {
    const open = ids.filter((id) => id in arrangement.tabs);
    if (open.length === 0) return arrangement;
    const home = arrangement.focused === null ? null : containerOf(arrangement, arrangement.focused);
    const tabs = Object.fromEntries(Object.entries(arrangement.tabs).filter(([id]) => !open.includes(id)));
    const result = tidy({ ...takeOut(arrangement, open), tabs });
    if (result.focused === null || result.focused in tabs || home === null) return settleFocus(result);
    const left = tabsIn(result, home).find((id) => isShown(result, id));
    return settleFocus({ ...result, focused: left ?? null });
}

/**
 * Closes Tabs in favour of another one, which takes over where one of them was on show beside it
 *
 * @param arrangement the arrangement
 * @param into the Tab that stays
 * @param ids the Tabs that close
 *
 * @returns the arrangement without them, with the Tab that stays where it was
 */
export function mergeTabs(arrangement: Arrangement, into: string, ids: Array<string>): Arrangement {
    const container = containerOf(arrangement, into);
    if (container === null) return arrangement;
    const beside = tabsIn(arrangement, container).filter((id) => ids.includes(id));
    const taken = (id: string | null) => (id !== null && beside.includes(id) ? into : id);
    let result = { ...arrangement, focused: taken(arrangement.focused) };
    if ("side" in container) {
        const edge = result.edges[container.side];
        const over = { ...edge, selected: taken(edge.selected), recent: taken(edge.recent) };
        result = { ...result, edges: { ...result.edges, [container.side]: over } };
    } else {
        result = withGroup(result, container.group, (group) => ({ ...group, selected: taken(group.selected) }));
    }
    return closeTabs(result, ids);
}

/**
 * Turns a preview Tab into an ordinary one
 *
 * @param arrangement the arrangement
 * @param id the Tab
 *
 * @returns the arrangement, the same one where the Tab was no preview
 */
export function keepTab(arrangement: Arrangement, id: string): Arrangement {
    return arrangement.tabs[id]?.preview === true ? changeTab(arrangement, id, { preview: false }) : arrangement;
}

/**
 * Changes what a Tab shows, without moving it
 *
 * @param arrangement the arrangement
 * @param id the Tab
 * @param change what changes
 *
 * @returns the arrangement, the same one where nothing changes
 */
export function changeTab(arrangement: Arrangement, id: string, change: Partial<Omit<Tab, "id">>): Arrangement {
    const tab = arrangement.tabs[id];
    if (tab === undefined) return arrangement;
    const next = { ...tab, ...change };
    if (JSON.stringify(next) === JSON.stringify(tab)) return arrangement;
    return { ...arrangement, tabs: { ...arrangement.tabs, [id]: next } };
}

/**
 * Moves a Tab, which also keeps a preview
 *
 * @param arrangement the arrangement
 * @param id the Tab
 * @param to where it goes
 * @param newId names the group and the split a move may create
 *
 * @returns the arrangement, the same one where the Tab already lies there
 */
export function moveTab(arrangement: Arrangement, id: string, to: Destination, newId: string): Arrangement {
    const from = containerOf(arrangement, id);
    if (from === null) return arrangement;
    const kept = keepTab(arrangement, id);
    if ("side" in to || ("group" in to && to.split === undefined)) {
        const target = existing(arrangement, to);
        if (sameContainer(from, target)) return focusTab(kept, id);
        const out = takeOut(kept, [id]);
        return focusTab(tidy(withTabs(out, target, [...tabsIn(out, target), id], id)), id);
    }

    const created: Group = { kind: "group", id: newId, weight: FULL_WEIGHT, tabs: [id], selected: id };
    if ("outer" in to) {
        const groups = groupsOf(arrangement);
        if (groups.length === 1 && groups[0].tabs.length === 1 && groups[0].tabs[0] === id) return arrangement;
        const out = takeOut(kept, [id]);
        return focusTab(tidy({ ...out, middle: besideAll(out.middle, created, to.outer) }), id);
    }

    const target = groupsOf(arrangement).find((group) => group.id === to.group);
    if (target === undefined || (target.tabs.length === 1 && target.tabs[0] === id)) return arrangement;
    const beside = to.split === "left" || to.split === "right";
    const first = to.split === "left" || to.split === "top";
    const walk = (split: Split, sideBySide: boolean): Split => ({
        ...split,
        children: split.children.flatMap((child): Array<Group | Split> => {
            if (child.kind === "split") return [walk(child, !sideBySide)];
            if (child.id !== target.id) return [child];
            const half = child.weight / 2;
            const old = { ...child, weight: half };
            const added = { ...created, weight: half };
            const parts = first ? [added, old] : [old, added];
            if (beside === sideBySide) return parts;
            return [{ kind: "split", id: `${newId}-split`, weight: child.weight, children: parts }];
        }),
    });
    const out = takeOut(kept, [id]);
    return focusTab(tidy({ ...out, middle: walk(out.middle, true) }), id);
}

/**
 * Lays a new group on one side of everything in the middle
 *
 * @param middle the middle
 * @param created the group
 * @param side the side
 *
 * @returns the middle with the group
 */
function besideAll(middle: Split, created: Group, side: SplitSide): Split {
    const first = side === "left" || side === "top";
    if (side === "left" || side === "right") {
        const weight = middle.children.reduce((sum, child) => sum + child.weight, 0) / middle.children.length;
        const added = { ...created, weight };
        return { ...middle, children: first ? [added, ...middle.children] : [...middle.children, added] };
    }
    const before: Split = { ...middle, id: `${created.id}-row`, weight: FULL_WEIGHT };
    return {
        ...middle,
        children: [
            {
                kind: "split",
                id: `${created.id}-split`,
                weight: FULL_WEIGHT,
                children: first ? [created, before] : [before, created],
            },
        ],
    };
}

/**
 * Changes the place of a Tab among those lying with it
 *
 * @param arrangement the arrangement
 * @param id the Tab
 * @param step how many places it goes, negative towards the beginning
 *
 * @returns the arrangement, the same one where the Tab is at that end already
 */
export function shiftTab(arrangement: Arrangement, id: string, step: number): Arrangement {
    const container = containerOf(arrangement, id);
    if (container === null) return arrangement;
    const tabs = tabsIn(arrangement, container);
    const from = tabs.indexOf(id);
    const to = Math.max(0, Math.min(tabs.length - 1, from + step));
    if (to === from) return arrangement;
    const next = tabs.filter((other) => other !== id);
    next.splice(to, 0, id);
    return withTabs(keepTab(arrangement, id), container, next, selectedIn(arrangement, container));
}

/**
 * Opens a second Tab showing the same, right behind the first
 *
 * @param arrangement the arrangement
 * @param id the Tab
 * @param newId names the second one
 *
 * @returns the arrangement with both
 */
export function duplicateTab(arrangement: Arrangement, id: string, newId: string): Arrangement {
    const container = containerOf(arrangement, id);
    if (container === null) return arrangement;
    const copy: Tab = { ...arrangement.tabs[id], id: newId, preview: false };
    return addTab(arrangement, copy, container, tabsIn(arrangement, container).indexOf(id) + 1);
}

/**
 * Lets the edge or group of a Tab fill the whole Workspace, or ends that. Nothing else changes, so
 * that everything lies where it did afterwards.
 *
 * @param arrangement the arrangement
 * @param id the Tab
 *
 * @returns the arrangement, working in the Tab; the same one for a Tab that is not open
 */
export function toggleMaximized(arrangement: Arrangement, id: string): Arrangement {
    const container = containerOf(arrangement, id);
    if (container === null) return arrangement;
    const maximized = sameContainer(arrangement.maximized, container) ? null : container;
    return { ...focusTab(arrangement, id), maximized };
}

/**
 * Collapses an edge, or opens it with the Tab shown last; an edge behind something maximized shows again
 *
 * @param arrangement the arrangement
 * @param side the edge
 *
 * @returns the arrangement; an edge without Tabs stays collapsed
 */
export function toggleEdge(arrangement: Arrangement, side: Side): Arrangement {
    const edge = arrangement.edges[side];
    if (arrangement.maximized !== null) {
        const uncovered = { ...arrangement, maximized: null };
        return edge.selected === null ? toggleEdge(uncovered, side) : uncovered;
    }
    if (edge.selected === null) return settleFocus(openEdge(arrangement, side));
    return settleFocus(withTabs(arrangement, { side }, edge.tabs, null));
}

/**
 * Opens an edge with the Tab shown last, or the first one, without working in it
 *
 * @param arrangement the arrangement
 * @param side the edge
 *
 * @returns the arrangement, the same one where the edge is open or has no Tabs
 */
export function openEdge(arrangement: Arrangement, side: Side): Arrangement {
    const { tabs, selected, recent } = arrangement.edges[side];
    const next = selected ?? recent ?? tabs[0] ?? null;
    return next === selected ? arrangement : withTabs(arrangement, { side }, tabs, next);
}

/**
 * Collapses an edge, whether or not it is maximized
 *
 * @param arrangement the arrangement
 * @param side the edge
 *
 * @returns the arrangement, the same one where the edge was collapsed
 */
export function collapseEdge(arrangement: Arrangement, side: Side): Arrangement {
    const { tabs, selected } = arrangement.edges[side];
    if (selected === null) return arrangement;
    const maximized = sameContainer(arrangement.maximized, { side }) ? null : arrangement.maximized;
    return settleFocus({ ...withTabs(arrangement, { side }, tabs, null), maximized });
}

/**
 * Leaves only one of the left and right edges open, where there is no room for both beside the middle:
 * the one opened last, or the one with the active Tab
 *
 * @param before the arrangement so far
 * @param after the arrangement that follows
 *
 * @returns the arrangement that follows, with one of them collapsed where both were open
 */
export function keepOneSide(before: Arrangement, after: Arrangement): Arrangement {
    if (after.edges.left.selected === null || after.edges.right.selected === null) return after;
    const opened = SIDES.find((side) => side !== "bottom" && before.edges[side].selected === null);
    const kept = opened ?? (after.edges.right.tabs.includes(after.focused ?? "") ? "right" : "left");
    return collapseEdge(after, kept === "left" ? "right" : "left");
}

/**
 * Takes the Tabs of an arrangement that replaced another one away again, as far as nobody changed them
 *
 * @param current the arrangement now
 * @param made the arrangement as it was put in
 * @param sizes what the edges get back where they still have the sizes that were put in
 *
 * @returns the arrangement without them
 */
export function withoutUntouched(current: Arrangement, made: Arrangement, sizes: Arrangement): Arrangement {
    const untouched = Object.keys(made.tabs).filter((id) => current.tabs[id] === made.tabs[id]);
    const left = closeTabs(current, untouched);
    const edges = { ...left.edges };
    for (const side of SIDES) {
        if (edges[side].size === made.edges[side].size) edges[side] = { ...edges[side], size: sizes.edges[side].size };
    }
    return { ...left, edges };
}

/**
 * Undoes a close or a move: goes back to how the Tabs lay before it.
 *
 * Tabs opened since stay open, and Tabs that disappeared for another reason, such as a
 * replaced preview, do not come back. A preview that comes back beside a newer one is kept.
 * What was closed shows again, while a Tab that goes back to a collapsed edge or behind another Tab
 * stays there.
 *
 * @param current the arrangement now
 * @param before the arrangement before the step
 * @param closed the Tabs the step closed
 *
 * @returns the arrangement without the step
 */
export function restoreInto(current: Arrangement, before: Arrangement, closed: Array<string>): Arrangement {
    const lost = Object.keys(before.tabs).filter((id) => !(id in current.tabs) && !closed.includes(id));
    const opened = Object.keys(current.tabs).filter((id) => !(id in before.tabs));
    const tabs: Record<string, Tab> = {};
    const previewing = Object.values(current.tabs).some((tab) => tab.preview);
    for (const [id, tab] of Object.entries(before.tabs)) {
        if (lost.includes(id)) continue;
        tabs[id] = current.tabs[id] ?? (previewing && tab.preview ? { ...tab, preview: false } : tab);
    }

    let result: Arrangement = { ...takeOut(before, lost), tabs, maximized: current.maximized };
    for (const id of opened) {
        const lay = containerOf(current, id)!;
        const there =
            "side" in lay || groupsOf(result).some((group) => group.id === lay.group)
                ? lay
                : { group: middleGroup(result).id };
        result = withTabs(result, there, [...tabsIn(result, there), id], selectedIn(result, there));
        result = { ...result, tabs: { ...result.tabs, [id]: current.tabs[id] } };
    }
    const edges = { ...result.edges };
    for (const side of SIDES) edges[side] = { ...edges[side], size: current.edges[side].size };
    result = tidy({ ...result, edges });
    const back = closed.filter((id) => id in result.tabs);
    const reopened = back.find((id) => id === before.focused) ?? back[0];
    if (reopened !== undefined) return focusTab(result, reopened);
    const { focused } = current;
    const stays =
        focused !== null &&
        (isShown(result, focused) || sameContainer(containerOf(current, focused), containerOf(result, focused)));
    return settleFocus(stays ? focusTab(result, focused) : result);
}
