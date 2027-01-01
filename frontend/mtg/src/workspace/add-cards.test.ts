import { expect, it } from "vitest";
import type { DeckRole, MeResponse } from "src/api/generated";
import { addZoneKey, searchSimilar } from "src/workspace/add-cards";
import { BLOCKS } from "src/workspace/blocks";
import type { SubjectRef } from "src/workspace/subjects";
import { WorkspaceStore } from "src/workspace/workspace-store";

const account = {} as MeResponse;
const query = "otag:ramp";

/**
 * A Workspace with the card details of a deck or collection open
 *
 * @param subject the deck or collection
 * @param role the reader's role on it
 *
 * @returns the Workspace, and the Tab with the card details
 */
function start(subject: SubjectRef, role?: DeckRole) {
    const store = new WorkspaceStore({ blocks: BLOCKS, saved: null, save: () => undefined, notify: () => undefined });
    store.describe(subject, { name: "one", role });
    return { store, tab: store.open({ block: "card-details", subject, params: {}, tail: "" }) };
}

const deck: SubjectRef = { kind: "deck", area: "own", id: "d1" };

it("searches where cards are added to the deck", () => {
    const { store, tab } = start(deck, "Editor");
    const id = searchSimilar(store, account, tab, query);
    expect(store.getState().arrangement.tabs[id].block).toBe("add-cards");
    expect(store.getState().arrangement.focused).toBe(id);
    expect(store.subjectOf(id)).toEqual(deck);
    expect(store.view(id, "query")).toBe(query);
});

it("starts afresh in the Tab that is open already", () => {
    const { store, tab } = start(deck, "Owner");
    const id = searchSimilar(store, account, tab, query);
    const asked = store.view(id, "asked");
    store.setView(id, addZoneKey("d1"), "Commander");
    expect(searchSimilar(store, account, tab, query)).toBe(id);
    expect(store.view(id, "asked")).not.toBe(asked);
    expect(store.view(id, addZoneKey("d1"))).toBe("Main");
});

it("keeps the zone the cards go into", () => {
    const { store, tab } = start(deck, "Owner");
    const id = searchSimilar(store, account, tab, query);
    store.setView(id, addZoneKey("d1"), "Maybe");
    searchSimilar(store, account, tab, query);
    expect(store.view(id, addZoneKey("d1"))).toBe("Maybe");
});

it.each<[string, SubjectRef, DeckRole | undefined]>([
    ["a deck the reader only looks at", { ...deck, area: "collaborating" }, "Viewer"],
    ["a collection", { kind: "collection", area: "own", id: "c1" }, undefined],
])("searches all cards for %s", (_, subject, role) => {
    const { store, tab } = start(subject, role);
    const id = searchSimilar(store, account, tab, query);
    expect(store.getState().arrangement.tabs[id].block).toBe("card-search");
    expect(store.view(id, "query")).toBe(query);
});
