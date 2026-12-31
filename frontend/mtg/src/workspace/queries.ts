/** What several Tabs of the Workspace read, kept once for all of them */

import { queryOptions } from "@tanstack/react-query";
import type { QueryClient } from "@tanstack/react-query";
import { Api } from "src/api/api";
import { WORKSPACE_KEY } from "src/workspace/workspace-key";

export { WORKSPACE_KEY };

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

/** What every format and every bracket asks of a deck */
export const deckRulesQuery = queryOptions({
    queryKey: [WORKSPACE_KEY, "formats"],
    queryFn: async () => Api.decks.formats(),
});

/** The offered formats */
export const formatsQuery = queryOptions({
    ...deckRulesQuery,
    select: ({ formats }) => formats,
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
