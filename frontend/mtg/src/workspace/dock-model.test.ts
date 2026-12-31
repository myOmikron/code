import { Actions, DockLocation, TabNode } from "flexlayout-react";
import { describe, expect, it } from "vitest";
import { addTab, emptyArrangement, focusTab, groupsOf, moveTab } from "src/workspace/arrangement";
import type { Arrangement } from "src/workspace/arrangement";
import { DockModel } from "src/workspace/dock-model";

const tab = (id: string) => ({
    id,
    block: id,
    subject: null,
    params: {},
    tail: "",
    preview: false,
    name: null,
});
const nameOf = (entry: { id: string }) => entry.id;

/** @returns the tree on the left and two groups in the middle, working in the first */
function arranged(): Arrangement {
    let result = addTab(emptyArrangement(), tab("tree"), { side: "left" });
    for (const id of ["home", "a", "b"]) result = addTab(result, tab(id), "middle");
    return focusTab(moveTab(result, "b", { group: "main", split: "right" }, "g2"), "home");
}

describe("the docking library's model", () => {
    it("stays the same while only the active Tab changes, so that a drag is not interrupted", () => {
        const dock = new DockModel();
        const start = arranged();
        const model = dock.modelFor(start, nameOf);
        expect(dock.modelFor(focusTab(start, "b"), nameOf)).toBe(model);
        expect(dock.modelFor(focusTab(start, "a"), nameOf)).not.toBe(model);
    });

    it("stays the same after a change of its own", () => {
        const dock = new DockModel();
        const start = arranged();
        const model = dock.modelFor(start, nameOf);
        const action = Actions.moveNode("home", "border_right", DockLocation.CENTER, -1, true);
        model.doAction(action);
        const change = dock.read(action, start);
        expect(change).toMatchObject({ focus: "home", moved: true });
        expect(change.arrangement.edges.right.tabs).toEqual(["home"]);
        expect(dock.modelFor(change.arrangement, nameOf)).toBe(model);
    });

    it("does not take a click into another group for working in the Tab on show there", () => {
        const dock = new DockModel();
        const start = arranged();
        const model = dock.modelFor(start, nameOf);
        const action = Actions.setActiveTabset(groupsOf(start)[1].id);
        model.doAction(action);
        expect(dock.read(action, start)).toMatchObject({ focus: null, moved: false });
    });

    it("carries new names over", () => {
        const dock = new DockModel();
        const start = arranged();
        const model = dock.modelFor(start, nameOf);
        const renamed = dock.modelFor(start, () => "x");
        expect(renamed).not.toBe(model);
        expect((renamed.getNodeById("home") as TabNode).getName()).toBe("x");
    });
});
