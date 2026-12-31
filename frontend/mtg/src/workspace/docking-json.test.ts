import { Actions, DockLocation, Model } from "flexlayout-react";
import { describe, expect, it } from "vitest";
import { addTab, emptyArrangement, groupsOf, moveTab, toggleEdge, toggleMaximized } from "src/workspace/arrangement";
import type { Arrangement } from "src/workspace/arrangement";
import { fromDocking, toDocking } from "src/workspace/docking-json";

const tab = (id: string) => ({
    id,
    block: id,
    subject: null,
    params: {},
    tail: "",
    preview: false,
    name: null,
});

/** @returns the tree on the left, the details on the right and three groups in the middle */
function arranged(): Arrangement {
    let result = addTab(emptyArrangement(), tab("tree"), { side: "left" });
    result = addTab(result, tab("details"), { side: "right" });
    for (const id of ["home", "a", "b"]) result = addTab(result, tab(id), "middle");
    result = moveTab(result, "a", { group: "main", split: "right" }, "g2");
    return moveTab(result, "b", { group: "g2", split: "bottom" }, "g3");
}

const model = (arrangement: Arrangement) => Model.fromJson(toDocking(arrangement, (entry) => entry.id));

describe("the docking library's form", () => {
    it("survives the way there and back", () => {
        const start = toggleEdge(arranged(), "right");
        expect(fromDocking(model(start).toJson(), start)).toEqual(start);
    });

    it("survives without any Tab in the middle", () => {
        const start = addTab(emptyArrangement(), tab("tree"), { side: "left" });
        const result = fromDocking(model(start).toJson(), start);
        expect(groupsOf(result)).toMatchObject([{ tabs: [], selected: null }]);
        expect(result.recentGroup).toBe(groupsOf(result)[0].id);
    });

    it("reads a drag to the bottom edge", () => {
        const start = arranged();
        const moved = model(start);
        moved.doAction(Actions.moveNode("home", "border_bottom", DockLocation.CENTER, -1, true));
        const result = fromDocking(moved.toJson(), start);
        expect(result.edges.bottom).toMatchObject({ tabs: ["home"], selected: "home" });
        expect(groupsOf(result).map((group) => group.tabs)).toEqual([["a"], ["b"]]);
    });

    it("reads a drag that splits a group", () => {
        const start = arranged();
        const moved = model(start);
        moved.doAction(Actions.moveNode("details", "main", DockLocation.TOP, -1, true));
        const result = fromDocking(moved.toJson(), start);
        expect(groupsOf(result).map((group) => group.tabs)).toEqual([["details"], ["home"], ["a"], ["b"]]);
        expect(result.edges.right).toMatchObject({ tabs: [], selected: null, recent: null });
    });

    it("remembers which Tab a collapsed edge showed", () => {
        const start = arranged();
        const moved = model(start);
        moved.doAction(Actions.selectTab("tree"));
        const result = fromDocking(moved.toJson(), start);
        expect(result.edges.left).toMatchObject({ selected: null, recent: "tree" });
    });

    it.each(["home", "tree", "details"])("shows nothing but the group of %s when that is maximized", (id) => {
        const start = toggleMaximized(arranged(), id);
        const shown = model(start);
        expect(shown.toJson().borders?.map((border) => border.show)).toEqual([false, false, false]);
        expect(shown.getMaximizedTabset()?.getSelectedNode()?.getId()).toBe(id);
        expect(fromDocking(shown.toJson(), start)).toEqual(start);
    });

    it("keeps every Tab while one is maximized, so that none loses its view", () => {
        const start = toggleMaximized(arranged(), "tree");
        const shown = model(start);
        for (const id of Object.keys(start.tabs)) expect(shown.getNodeById(id)).toBeDefined();
    });

    it("reads a new order in a maximized edge", () => {
        const start = toggleMaximized(addTab(arranged(), tab("cards"), { side: "left" }), "cards");
        const moved = model(start);
        moved.doAction(Actions.moveNode("cards", moved.getMaximizedTabset()!.getId(), DockLocation.CENTER, 0, true));
        const result = fromDocking(moved.toJson(), start);
        expect(result.edges.left).toMatchObject({ tabs: ["cards", "tree"], selected: "cards" });
        expect(groupsOf(result)).toEqual(groupsOf(start));
    });

    it("never lets a Tab float", () => {
        const { global } = toDocking(arranged(), (entry) => entry.id);
        expect(global).toMatchObject({ tabEnableFloat: false, tabEnablePopout: false });
    });
});
