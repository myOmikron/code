import type { MeResponse } from "src/api/generated";
import { blockById } from "src/workspace/blocks";
import { isOffered } from "src/workspace/building-block";
import { subjectKey } from "src/workspace/subjects";
import type { WorkspaceStore } from "src/workspace/workspace-store";

/**
 * Names the zone an "Add cards" Tab adds to within the view of the Tab
 *
 * @param deck the deck's uuid
 *
 * @returns the key
 */
export function addZoneKey(deck: string): string {
    return `zone:${deck}`;
}

/**
 * Searches for cards like one shown in a Tab: where cards are added to the Tab's deck, held to what
 * the deck may play. Without a deck the reader may change, all cards are searched.
 *
 * @param store the Workspace
 * @param account the Account
 * @param tab the Tab the search comes from
 * @param query the query, in Scryfall's syntax
 *
 * @returns the Tab that searches
 */
export function searchSimilar(store: WorkspaceStore, account: MeResponse, tab: string, query: string): string {
    const subject = store.subjectOf(tab);
    const adding = blockById("add-cards");
    const role = subject === null ? null : (store.getState().subjects[subjectKey(subject)]?.role ?? null);
    const adds = subject?.kind === "deck" && adding !== undefined && isOffered(adding, { account, subject, role });
    const id = adds
        ? store.open({ block: "add-cards", subject, params: {}, tail: "" })
        : store.openBlock("card-search");
    if (adds && store.view(id, addZoneKey(subject.id)) === "Commander") {
        store.setView(id, addZoneKey(subject.id), "Main");
    }
    store.setView(id, "query", query);
    store.setView(id, "asked", Number(store.view(id, "asked") ?? 0) + 1);
    return id;
}
