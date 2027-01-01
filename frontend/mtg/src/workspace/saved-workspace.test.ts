import { describe, expect, it } from "vitest";
import { addTab, emptyArrangement, groupsOf, toggleMaximized } from "src/workspace/arrangement";
import { firstArrangement, parseWorkspace, storageKey } from "src/workspace/saved-workspace";
import type { SavedWorkspace } from "src/workspace/saved-workspace";

const BLOCKS = [
    { id: "home", path: "/home", order: 1, start: "middle" as const },
    { id: "tree", path: "/decks", order: 0, start: "left" as const },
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
