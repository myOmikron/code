import { useEffect, useSyncExternalStore } from "react";
import { useTabActive, useTabId, useWorkspace } from "src/context/workspace-context";
import type { GoldfishTable, TableState } from "src/workspace/deck/goldfish-table";

/**
 * The test game of the Tab around the component. A game played on in another window is taken over.
 *
 * @param deck the deck the Tab shows
 *
 * @returns the table and what lies on it
 */
export function useGoldfishTable(deck: string): [GoldfishTable, TableState] {
    const { goldfish } = useWorkspace();
    const table = goldfish.table(useTabId(), deck);
    const state = useSyncExternalStore(table.subscribe, table.getState);
    const active = useTabActive();

    useEffect(() => {
        table.refresh();
    }, [table, active]);

    return [table, state];
}
