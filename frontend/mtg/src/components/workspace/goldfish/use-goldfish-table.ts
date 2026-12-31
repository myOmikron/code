import { useEffect, useSyncExternalStore } from "react";
import { useTabActive } from "src/context/workspace-context";
import { goldfishTable } from "src/workspace/deck/goldfish-table";
import type { GoldfishTable, TableState } from "src/workspace/deck/goldfish-table";

/**
 * The test game of a deck, the same one in every Tab. A game played on in another window or in the
 * Classic layout is taken over.
 *
 * @param deck the deck
 *
 * @returns the table and what lies on it
 */
export function useGoldfishTable(deck: string): [GoldfishTable, TableState] {
    const table = goldfishTable(deck);
    const state = useSyncExternalStore(table.subscribe, table.getState);
    const active = useTabActive();

    useEffect(() => {
        table.refresh();
    }, [table, active]);

    useEffect(() => {
        window.addEventListener("storage", table.refresh);
        return () => window.removeEventListener("storage", table.refresh);
    }, [table]);

    return [table, state];
}
