import { createContext, useContext } from "react";

/** Runs the search for similar cards, with a query in Scryfall's syntax */
export type SimilarSearch = (query: string) => void;

/**
 * Where the search for similar cards runs: the Tabs of the Workspace open it in another Tab. `null`
 * where nothing says otherwise, which opens it in a dialog.
 */
export const SimilarSearchContext = createContext<SimilarSearch | null>(null);

/**
 * Access the place the search for similar cards runs in
 *
 * @returns runs the search there, `null` for a dialog
 */
export function useSimilarSearch(): SimilarSearch | null {
    return useContext(SimilarSearchContext);
}
