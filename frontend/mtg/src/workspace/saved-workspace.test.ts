import { describe, expect, it } from "vitest";
import {
    addTab,
    collapseEdge,
    emptyArrangement,
    focusTab,
    groupsOf,
    moveTab,
    toggleMaximized,
} from "src/workspace/arrangement";
import type { Arrangement } from "src/workspace/arrangement";
import { firstArrangement, parseWorkspace, storageKey } from "src/workspace/saved-workspace";
import type { SavedWorkspace } from "src/workspace/saved-workspace";

const BLOCKS = [
    { id: "home", paths: ["/home"], order: 1, start: "middle" as const },
    { id: "tree", paths: ["/decks"], order: 0, start: "left" as const },
    { id: "lists", order: 2, start: "left" as const },
    { id: "details", order: 3, start: "right" as const },
    { id: "cards", order: 4 },
];

const tab = (id: string, block = id) => ({
    id,
    block,
    subject: null,
    params: {},
    tail: "",
    preview: false,
});

const saved = (): SavedWorkspace => ({
    version: 1,
    arrangement: addTab(addTab(emptyArrangement(), tab("tree"), { side: "left" }), tab("home"), "middle"),
    actives: { deck: { kind: "deck", area: "own", id: "atraxa" }, collection: null, last: "deck" },
    edgesOpened: false,
    joined: ["details"],
    subjects: { "deck:own:atraxa": { name: "Atraxa" } },
    views: { home: { scroll: 12 } },
});

describe("the first start", () => {
    it("shows the deck tree left, home in the middle, card details in the collapsed right edge", () => {
        const { edges, tabs, focused, ...rest } = firstArrangement(BLOCKS);
        const blocks = (ids: Array<string>) => ids.map((id) => tabs[id].block);
        expect(blocks(edges.left.tabs)).toEqual(["tree", "lists"]);
        expect(tabs[edges.left.selected!].block).toBe("tree");
        expect(blocks(groupsOf({ ...rest, edges, tabs, focused })[0].tabs)).toEqual(["home"]);
        expect(blocks(edges.right.tabs)).toEqual(["details"]);
        expect(edges.right.selected).toBeNull();
        expect(edges.bottom).toMatchObject({ tabs: [], selected: null });
        expect(tabs[focused!].block).toBe("home");
    });
});

describe("the stored Workspace", () => {
    it("is kept per Account and per form factor", () => {
        const keys = [storageKey("a", "desktop"), storageKey("b", "desktop"), storageKey("a", "phone")];
        expect(new Set(keys).size).toBe(3);
    });

    it("comes back as it was", () => {
        expect(parseWorkspace(JSON.stringify(saved()), BLOCKS)).toEqual(saved());
    });

    it("comes back from before Tabs lost their own name", () => {
        const old = saved();
        const tabs = Object.fromEntries(
            Object.entries(old.arrangement.tabs).map(([id, tab]) => [id, { ...tab, name: "Wants" }]),
        );
        const raw = JSON.stringify({ ...old, arrangement: { ...old.arrangement, tabs } });
        expect(parseWorkspace(raw, BLOCKS)).toEqual(old);
    });

    it.each(["home", "tree"])("comes back with the group of %s maximized", (id) => {
        const old = { ...saved(), arrangement: toggleMaximized(saved().arrangement, id) };
        expect(parseWorkspace(JSON.stringify(old), BLOCKS)).toEqual(old);
    });

    it.each([{ side: "top" }, { side: "right" }, { group: "ghost" }, "main"])(
        "drops a maximized group that is not there: %j",
        (maximized) => {
            const old = saved();
            const raw = JSON.stringify({ ...old, arrangement: { ...old.arrangement, maximized } });
            expect(parseWorkspace(raw, BLOCKS)?.arrangement.maximized).toBeNull();
        },
    );

    it("is dropped when it cannot be read", () => {
        const broken = saved() as unknown as { arrangement: { edges: unknown } };
        broken.arrangement.edges = { left: null };
        for (const raw of [null, "", "{", "null", '{"version":2}', JSON.stringify(broken)]) {
            expect(parseWorkspace(raw, BLOCKS)).toBeNull();
        }
    });

    it("drops Tabs of building blocks that no longer exist", () => {
        const old = saved();
        old.arrangement = addTab(old.arrangement, tab("x", "removed"), "middle");
        const result = parseWorkspace(JSON.stringify(old), BLOCKS)!;
        expect(Object.keys(result.arrangement.tabs)).toEqual(["tree", "home"]);
        expect(result.arrangement.focused).toBe("home");
    });

    it("drops references that lead nowhere", () => {
        const old = saved();
        old.arrangement.edges.left = { ...old.arrangement.edges.left, tabs: ["tree", "ghost"], selected: "ghost" };
        const result = parseWorkspace(JSON.stringify(old), BLOCKS)!;
        expect(result.arrangement.edges.left).toMatchObject({ tabs: ["tree"], selected: null });
    });
});

describe("Tabs of blocks that became one", () => {
    const EXPLORING = [
        { id: "home", paths: ["/home"] },
        { id: "search" },
        { id: "explorer", paths: ["/decks", "/boxes"], replaces: ["tree", "boxes"] },
    ];
    const LEFT = { side: "left" } as const;

    /**
     * An arrangement as it was stored, read again
     *
     * @param arrangement the arrangement
     *
     * @returns the block of every Tab, by edge and for each group of the middle, with what is on show
     */
    function read(arrangement: Arrangement) {
        const result = parseWorkspace(JSON.stringify({ ...saved(), arrangement }), EXPLORING)!.arrangement;
        const blocks = (ids: Array<string>) => ids.map((id) => result.tabs[id].block);
        return {
            result,
            left: blocks(result.edges.left.tabs),
            right: blocks(result.edges.right.tabs),
            middle: groupsOf(result).map((group) => blocks(group.tabs)),
        };
    }
    const lying = (...tabs: Array<[string, Parameters<typeof addTab>[2]]>) =>
        tabs.reduce((before, [block, at]) => addTab(before, tab(block), at), emptyArrangement());

    it("leave the new one in the same place of an edge, with what the Tab kept", () => {
        const before = lying(["search", LEFT], ["tree", LEFT], ["home", "middle"]);
        before.tabs.tree.tail = "?folder=f1";
        const { left, middle, result } = read(before);
        expect(left).toEqual(["search", "explorer"]);
        expect(middle).toEqual([["home"]]);
        expect(result.tabs.tree).toMatchObject({ block: "explorer", tail: "" });
        expect(result.edges).toEqual(before.edges);
        expect(result.focused).toBe("home");
    });

    it("leave the new one in the same place of the middle", () => {
        const before = moveTab(
            lying(["home", "middle"], ["tree", "middle"]),
            "tree",
            { group: "main", split: "right" },
            "beside",
        );
        expect(read(before).middle).toEqual([["home"], ["explorer"]]);
    });

    it("become one where the first of them was, the others close", () => {
        const both = lying(["tree", LEFT], ["search", LEFT], ["boxes", LEFT], ["home", "middle"]);
        expect(read(both).left).toEqual(["explorer", "search"]);
        const apart = lying(["boxes", { side: "right" }], ["home", "middle"], ["tree", "middle"]);
        expect(read(apart)).toMatchObject({ right: [], middle: [["home", "explorer"]] });
        const joined = { ...lying(["explorer", LEFT], ["home", "middle"], ["boxes", "middle"]) };
        expect(read(joined)).toMatchObject({ left: ["explorer"], middle: [["home"]] });
    });

    it("show the new one where one that closes was on show beside it", () => {
        const before = lying(["tree", LEFT], ["search", LEFT], ["home", "middle"], ["boxes", LEFT]);
        const { result } = read(before);
        expect(result.edges.left.selected).toBe("tree");
        expect(result.focused).toBe("tree");
        const shut = collapseEdge(focusTab(before, "home"), "left");
        expect(shut.edges.left).toMatchObject({ selected: null, recent: "boxes" });
        expect(read(shut).result.edges.left).toMatchObject({ selected: null, recent: "tree" });
    });

    it("leave several of the new one alone where there is nothing to replace", () => {
        const before = lying(["home", "middle"], ["explorer", LEFT]);
        before.tabs.other = { ...tab("other", "explorer") };
        before.edges.left.tabs.push("other");
        expect(read(before).left).toEqual(["explorer", "explorer"]);
    });
});
