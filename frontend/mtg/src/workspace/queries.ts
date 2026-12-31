/** What several Tabs of the Workspace read, kept once for all of them */

import { queryOptions } from "@tanstack/react-query";
import type { QueryClient } from "@tanstack/react-query";
import { Api } from "src/api/api";

/** What every query of the Workspace starts its key with, so that all can be read again at once */
export const WORKSPACE_KEY = "workspace";

/** The reader's own decks */
export const ownDecksQuery = queryOptions({
    queryKey: [WORKSPACE_KEY, "decks", "own"],
    queryFn: async () => Api.decks.list(),
});

/** The decks others share with the reader */
export const sharedDecksQuery = queryOptions({
    queryKey: [WORKSPACE_KEY, "decks", "shared"],
    queryFn: async () => (await Api.decks.sharedWithMe()).decks,
});

/** The folders the reader files decks in */
export const deckFoldersQuery = queryOptions({
    queryKey: [WORKSPACE_KEY, "deck-folders"],
    queryFn: async () => (await Api.folders.list()).folders,
});

/** The offered formats */
export const formatsQuery = queryOptions({
    queryKey: [WORKSPACE_KEY, "formats"],
    queryFn: async () => (await Api.decks.formats()).formats,
});

/**
 * Reads everything the Workspace shows again, e.g. after something was changed on a Classic page
 *
 * @param client the query client
 *
 * @returns resolves once the visible Tabs are up to date
 */
export function refreshWorkspace(client: QueryClient): Promise<void> {
    return client.invalidateQueries({ queryKey: [WORKSPACE_KEY] });
}
