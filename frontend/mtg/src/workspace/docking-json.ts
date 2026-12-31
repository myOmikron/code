/** Translates an arrangement into FlexLayout's JSON and back */

import type { IGlobalAttributes, IJsonModel, IJsonRowNode, IJsonTabNode, IJsonTabSetNode } from "flexlayout-react";
import { groupsOf, SIDES } from "src/workspace/arrangement";
import type { Arrangement, Edge, Group, Side, Split, Tab } from "src/workspace/arrangement";

/** How FlexLayout behaves in the Workspace: nothing floats, nothing is renamed, a hidden Tab stays mounted */
const GLOBAL: IGlobalAttributes = {
    tabEnableFloat: false,
    tabEnablePopout: false,
    tabEnableRename: false,
    tabEnableRenderOnDemand: true,
    tabEnableScrollbars: false,
    tabSetEnableDeleteWhenEmpty: true,
    tabSetEnableMaximize: true,
    tabSetMinWidth: 160,
    tabSetMinHeight: 100,
    borderMinSize: 160,
    borderAutoSelectTabWhenClosed: true,
    borderEnableAutoHide: false,
};

/**
 * Writes an arrangement as FlexLayout's JSON
 *
 * @param arrangement the arrangement
 * @param nameOf what a Tab is called on its drag image and in the overflow menu
 *
 * @returns the JSON for `Model.fromJson`
 */
export function toDocking(arrangement: Arrangement, nameOf: (tab: Tab) => string): IJsonModel {
    const node = (id: string): IJsonTabNode => ({
        type: "tab",
        id,
        name: nameOf(arrangement.tabs[id]),
        component: arrangement.tabs[id].block,
    });
    const group = (entry: Group): IJsonTabSetNode => ({
        type: "tabset",
        id: entry.id,
        weight: entry.weight,
        selected: entry.selected === null ? -1 : entry.tabs.indexOf(entry.selected),
        active: entry.id === arrangement.recentGroup,
        maximized: entry.id === arrangement.maximized,
        children: entry.tabs.map(node),
    });
    const row = (split: Split): IJsonRowNode => ({
        type: "row",
        id: split.id,
        weight: split.weight,
        children: split.children.map((child) => (child.kind === "group" ? group(child) : row(child))),
    });
    return {
        global: GLOBAL,
        borders: SIDES.map((side) => {
            const edge = arrangement.edges[side];
            return {
                type: "border",
                location: side,
                size: edge.size,
                selected: edge.selected === null ? -1 : edge.tabs.indexOf(edge.selected),
                children: edge.tabs.map(node),
            };
        }),
        layout: row(arrangement.middle),
    };
}

/**
 * Reads where the Tabs lie from FlexLayout's JSON
 *
 * @param json what `Model.toJson` returned
 * @param previous the arrangement before, which knows what FlexLayout does not: what each Tab shows
 *
 * @returns the arrangement, whose active Tab is still that of the previous one
 */
export function fromDocking(json: IJsonModel, previous: Arrangement): Arrangement {
    const idsOf = (children: unknown): Array<string> =>
        ((children ?? []) as Array<IJsonTabNode>).flatMap((child) => (child.id === undefined ? [] : [child.id]));

    const edges = { ...previous.edges };
    for (const border of json.borders ?? []) {
        const side = SIDES.find((entry) => entry === border.location) as Side | undefined;
        if (side === undefined) continue;
        const before = previous.edges[side];
        const tabs = idsOf(border.children);
        const selected = tabs[border.selected ?? -1] ?? null;
        const recent = selected ?? before.selected ?? before.recent;
        const edge: Edge = {
            tabs,
            selected,
            recent: recent !== null && tabs.includes(recent) ? recent : null,
            size: border.size ?? before.size,
        };
        edges[side] = edge;
    }

    let recentGroup: string | null = null;
    let maximized: string | null = null;
    const readGroup = (entry: IJsonTabSetNode): Group => {
        const id = entry.id ?? "main";
        const tabs = idsOf(entry.children);
        if (entry.active === true) recentGroup = id;
        if (entry.maximized === true) maximized = id;
        return {
            kind: "group",
            id,
            weight: entry.weight ?? 100,
            tabs,
            selected: tabs[entry.selected ?? 0] ?? null,
        };
    };
    const readSplit = (entry: IJsonRowNode): Split => ({
        kind: "split",
        id: entry.id ?? "middle",
        weight: entry.weight ?? 100,
        children: (entry.children ?? []).map((child) =>
            child.type === "row" ? readSplit(child as IJsonRowNode) : readGroup(child as IJsonTabSetNode),
        ),
    });
    const middle = readSplit(json.layout);
    const groups = groupsOf({ ...previous, middle }).map((group) => group.id);
    const recent = previous.recentGroup;
    return {
        ...previous,
        edges,
        middle,
        recentGroup: recent !== null && groups.includes(recent) ? recent : (recentGroup ?? recent),
        maximized,
    };
}
