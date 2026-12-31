import { describe, expect, it } from "vitest";
import {
    SIDES,
    addTab,
    closeTabs,
    collapseEdge,
    containerOf,
    duplicateTab,
    emptyArrangement,
    focusTab,
    groupsOf,
    isShown,
    keepOneSide,
    keepTab,
    moveTab,
    restoreInto,
    shiftTab,
    toggleEdge,
    toggleMaximized,
} from "src/workspace/arrangement";
import type { Arrangement, Group, Split, Tab } from "src/workspace/arrangement";

const tab = (id: string, extra: Partial<Tab> = {}): Tab => ({
    id,
    block: id,
    subject: null,
    params: {},
    tail: "",
    preview: false,
    name: null,
    ...extra,
});

/** @returns the tree on the left, two Tabs in the middle and one on the right */
function arranged(): Arrangement {
    let result = emptyArrangement();
    result = addTab(result, tab("tree"), { side: "left" });
    result = addTab(result, tab("details"), { side: "right" });
    result = addTab(result, tab("home"), "middle");
    return addTab(result, tab("a"), "middle");
}

const middle = (arrangement: Arrangement) => groupsOf(arrangement).map((group) => group.tabs);

describe("opening", () => {
    it("puts a Tab into the middle, shows it and works in it", () => {
        const result = arranged();
        expect(middle(result)).toEqual([["home", "a"]]);
        expect(groupsOf(result)[0].selected).toBe("a");
        expect(result.focused).toBe("a");
    });

    it("opens in the group of the middle used last, also from an edge", () => {
        let result = moveTab(arranged(), "a", { group: groupsOf(arranged())[0].id, split: "right" }, "g2");
        result = focusTab(focusTab(result, "home"), "tree");
        expect(middle(addTab(result, tab("b"), "middle"))).toEqual([["home", "b"], ["a"]]);
    });

    it("falls back to the middle for a group that is gone", () => {
        expect(middle(addTab(arranged(), tab("b"), { group: "gone" }))).toEqual([["home", "a", "b"]]);
        expect(middle(moveTab(arranged(), "tree", { group: "gone" }, "g2"))).toEqual([["home", "a", "tree"]]);
    });

    it("replaces the preview Tab in its place", () => {
        let result = addTab(arranged(), tab("p1", { preview: true }), "middle");
        result = addTab(result, tab("b"), "middle");
        result = addTab(result, tab("p2", { preview: true }), "middle");
        expect(middle(result)).toEqual([["home", "a", "p2", "b"]]);
        expect(result.tabs.p1).toBeUndefined();
        expect(result.focused).toBe("p2");
    });

    it("leaves a kept preview Tab alone", () => {
        let result = keepTab(addTab(arranged(), tab("p1", { preview: true }), "middle"), "p1");
        result = addTab(result, tab("p2", { preview: true }), "middle");
        expect(middle(result)).toEqual([["home", "a", "p1", "p2"]]);
    });

    it("duplicates a Tab right behind it, kept", () => {
        const result = duplicateTab(arranged(), "home", "home2");
        expect(middle(result)).toEqual([["home", "home2", "a"]]);
        expect(result.tabs.home2).toMatchObject({ block: "home", preview: false });
        expect(result.focused).toBe("home2");
    });
});

describe("focusing", () => {
    it("reveals a Tab on a collapsed edge", () => {
        const collapsed = toggleEdge(arranged(), "left");
        expect(collapsed.edges.left.selected).toBeNull();
        const result = focusTab(collapsed, "tree");
        expect(result.edges.left.selected).toBe("tree");
        expect(result.focused).toBe("tree");
    });

    it("keeps the same arrangement when nothing changes", () => {
        const result = arranged();
        expect(focusTab(result, "a")).toBe(result);
        expect(focusTab(result, "gone")).toBe(result);
    });
});

describe("the edges", () => {
    it("opens again with the Tab shown last", () => {
        let result = addTab(arranged(), tab("lists"), { side: "left" });
        result = focusTab(result, "tree");
        result = toggleEdge(toggleEdge(result, "left"), "left");
        expect(result.edges.left.selected).toBe("tree");
    });

    it("returns to the middle when the Tab one works in is folded away", () => {
        const result = toggleEdge(focusTab(arranged(), "tree"), "left");
        expect(result.focused).toBe("a");
    });

    it("stays collapsed without a Tab", () => {
        expect(toggleEdge(arranged(), "bottom").edges.bottom.selected).toBeNull();
    });
});

describe("closing", () => {
    it("shows the neighbour and works in it", () => {
        const result = closeTabs(arranged(), ["a"]);
        expect(middle(result)).toEqual([["home"]]);
        expect(result.focused).toBe("home");
        expect(result.tabs.a).toBeUndefined();
    });

    it("removes an empty group but keeps the middle", () => {
        const split = moveTab(arranged(), "a", { group: groupsOf(arranged())[0].id, split: "bottom" }, "g2");
        expect(groupsOf(split)).toHaveLength(2);
        const one = closeTabs(split, ["a"]);
        expect(middle(one)).toEqual([["home"]]);
        const none = closeTabs(one, ["home"]);
        expect(middle(none)).toEqual([[]]);
        expect(none.focused).toBe("tree");
    });

    it("collapses an edge that lost its last Tab", () => {
        expect(closeTabs(arranged(), ["details"]).edges.right).toMatchObject({ tabs: [], selected: null });
    });
});

describe("moving", () => {
    it("docks a Tab at an edge and keeps a preview", () => {
        const preview = addTab(arranged(), tab("p", { preview: true }), "middle");
        const result = moveTab(preview, "p", { side: "bottom" }, "unused");
        expect(result.edges.bottom).toMatchObject({ tabs: ["p"], selected: "p" });
        expect(result.tabs.p.preview).toBe(false);
        expect(middle(result)).toEqual([["home", "a"]]);
    });

    it("splits to the right and to the bottom, one inside the other", () => {
        const start = addTab(arranged(), tab("b"), "middle");
        const first = groupsOf(start)[0].id;
        const right = moveTab(start, "a", { group: first, split: "right" }, "g2");
        const both = moveTab(right, "b", { group: "g2", split: "bottom" }, "g3");
        expect(middle(both)).toEqual([["home"], ["a"], ["b"]]);
        expect(both.middle.children).toHaveLength(2);
        expect(both.middle.children[1]).toMatchObject({ kind: "split" });
    });

    it("does not split a group off its only Tab", () => {
        const only = closeTabs(arranged(), ["a"]);
        expect(moveTab(only, "home", { group: groupsOf(only)[0].id, split: "right" }, "g2")).toBe(only);
    });
});

describe("moving without dragging", () => {
    const shape = (arrangement: Arrangement) => {
        const walk = (node: Split | Group): unknown => (node.kind === "group" ? node.tabs : node.children.map(walk));
        return walk(arrangement.middle);
    };

    it("splits to the left and above", () => {
        const { id } = groupsOf(arranged())[0];
        expect(shape(moveTab(arranged(), "a", { group: id, split: "left" }, "g2"))).toEqual([["a"], ["home"]]);
        expect(shape(moveTab(arranged(), "a", { group: id, split: "top" }, "g2"))).toEqual([[["a"], ["home"]]]);
    });

    it("lays a Tab on any side of all groups", () => {
        const start = addTab(
            moveTab(arranged(), "a", { group: groupsOf(arranged())[0].id, split: "right" }, "g2"),
            tab("b"),
            "middle",
        );
        expect(shape(moveTab(start, "b", { outer: "left" }, "g3"))).toEqual([["b"], ["home"], ["a"]]);
        expect(shape(moveTab(start, "b", { outer: "right" }, "g3"))).toEqual([["home"], ["a"], ["b"]]);
        expect(shape(moveTab(start, "b", { outer: "top" }, "g3"))).toEqual([[["b"], [["home"], ["a"]]]]);
        expect(shape(moveTab(start, "b", { outer: "bottom" }, "g3"))).toEqual([[[["home"], ["a"]], ["b"]]]);
    });

    it("has nothing to lay beside the only Tab of the middle", () => {
        const alone = closeTabs(arranged(), ["a"]);
        expect(moveTab(alone, "home", { outer: "top" }, "g2")).toBe(alone);
    });

    it("changes the order in a group, up to its ends", () => {
        const start = addTab(arranged(), tab("b"), "middle");
        expect(middle(shiftTab(start, "b", -1))).toEqual([["home", "b", "a"]]);
        expect(middle(shiftTab(start, "home", 1))).toEqual([["a", "home", "b"]]);
        expect(shiftTab(start, "b", 1)).toBe(start);
        expect(groupsOf(shiftTab(start, "home", 1))[0].selected).toBe("b");
    });
});

describe("collapsing an edge", () => {
    it("works also while the edge fills everything, and returns to the middle", () => {
        const result = collapseEdge(toggleMaximized(arranged(), "details"), "right");
        expect(result.edges.right).toMatchObject({ tabs: ["details"], selected: null, recent: "details" });
        expect(result.maximized).toBeNull();
        expect(result.focused).toBe("a");
    });

    it("keeps the same arrangement where nothing is open", () => {
        expect(collapseEdge(arranged(), "bottom")).toEqual(arranged());
    });
});

describe("a window with room for one side only", () => {
    const both = () => {
        const left = addTab(emptyArrangement(), tab("tree"), { side: "left" });
        return addTab(left, tab("details"), { side: "right" });
    };
    const open = (arrangement: Arrangement) => SIDES.filter((side) => arrangement.edges[side].selected !== null);

    it("collapses the side that was open when the other one opens", () => {
        const left = collapseEdge(both(), "right");
        expect(open(keepOneSide(left, both()))).toEqual(["right"]);
        const right = collapseEdge(both(), "left");
        expect(open(keepOneSide(right, both()))).toEqual(["left"]);
    });

    it("keeps the side with the active Tab when the window shrinks, else the left one", () => {
        expect(open(keepOneSide(both(), focusTab(both(), "details")))).toEqual(["right"]);
        const middleActive = addTab(both(), tab("deck"), "middle");
        expect(open(keepOneSide(middleActive, middleActive))).toEqual(["left"]);
    });

    it("leaves the bottom alone", () => {
        const all = addTab(both(), tab("search"), { side: "bottom" });
        expect(open(keepOneSide(all, all))).toContain("bottom");
    });
});

describe("undo", () => {
    it("brings a closed Tab back to its place", () => {
        const before = arranged();
        const after = closeTabs(before, ["home"]);
        const result = restoreInto(after, before, ["home"]);
        expect(middle(result)).toEqual([["home", "a"]]);
        expect(result.focused).toBe("home");
    });

    it("keeps what was opened since", () => {
        const before = arranged();
        const after = addTab(closeTabs(before, ["home"]), tab("new"), "middle");
        const result = restoreInto(after, before, ["home"]);
        expect(middle(result)).toEqual([["home", "a", "new"]]);
    });

    it("moves a Tab back and leaves out Tabs that are gone", () => {
        const before = addTab(arranged(), tab("p", { preview: true }), "middle");
        const moved = moveTab(before, "a", { side: "bottom" }, "unused");
        const later = addTab(moved, tab("p2", { preview: true }), "middle");
        const result = restoreInto(later, before, []);
        expect(containerOf(result, "a")).toEqual({ group: groupsOf(before)[0].id });
        expect(middle(result)).toEqual([["home", "a", "p2"]]);
        expect(result.edges.bottom.selected).toBeNull();
    });

    it("keeps what changed in the Tabs meanwhile", () => {
        const before = arranged();
        const after = closeTabs(before, ["home"]);
        const edited = { ...after, tabs: { ...after.tabs, a: { ...after.tabs.a, tail: "?q=x" } } };
        expect(restoreInto(edited, before, ["home"]).tabs.a.tail).toBe("?q=x");
    });
});

describe("maximizing", () => {
    it("covers the edges with a single group and gives them back untouched", () => {
        const start = arranged();
        const covered = toggleMaximized(start, "a");
        expect(["a", "tree", "details"].map((id) => isShown(covered, id))).toEqual([true, false, false]);
        expect(toggleMaximized(covered, "a")).toEqual(start);
    });

    it("works for an edge, which is opened for it", () => {
        const covered = toggleMaximized(toggleEdge(arranged(), "left"), "tree");
        expect(["a", "tree", "details"].map((id) => isShown(covered, id))).toEqual([false, true, false]);
        expect(covered.focused).toBe("tree");
        const back = toggleMaximized(covered, "tree");
        expect(["a", "tree", "details"].every((id) => isShown(back, id))).toBe(true);
    });

    it("switches Tabs within the group, and ends for a Tab outside of it", () => {
        const covered = toggleMaximized(arranged(), "a");
        const other = focusTab(covered, "home");
        expect([isShown(other, "home"), isShown(other, "tree")]).toEqual([true, false]);
        const tree = focusTab(covered, "tree");
        expect([isShown(tree, "a"), isShown(tree, "tree")]).toEqual([true, true]);
    });

    it("ends with its last Tab, not before", () => {
        const covered = toggleMaximized(arranged(), "a");
        const left = closeTabs(covered, ["a"]);
        expect([left.focused, isShown(left, "tree")]).toEqual(["home", false]);
        expect(isShown(closeTabs(left, ["home"]), "tree")).toBe(true);
        expect(isShown(closeTabs(toggleMaximized(arranged(), "tree"), ["tree"]), "a")).toBe(true);
    });

    it("ends when an edge is asked for, which is open then", () => {
        const result = toggleEdge(toggleMaximized(arranged(), "a"), "left");
        expect([isShown(result, "tree"), isShown(result, "details")]).toEqual([true, true]);
    });

    it("is not brought back by undoing an earlier step", () => {
        const before = toggleMaximized(arranged(), "a");
        const now = closeTabs(toggleMaximized(before, "a"), ["home"]);
        expect(isShown(restoreInto(now, before, ["home"]), "tree")).toBe(true);
    });
});
