import { useCallback } from "react";
import { useWorkspace } from "src/context/workspace-context";

/** @returns shows the card search with a query, in the Tab that is open already where there is one */
export function useSearchCards(): (query: string) => void {
    const { store } = useWorkspace();
    return useCallback(
        (query) => {
            const id = store.openBlock("card-search");
            store.setView(id, "query", query);
            store.setView(id, "asked", Number(store.view(id, "asked") ?? 0) + 1);
        },
        [store],
    );
}
