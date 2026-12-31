import { useCallback } from "react";
import { useWorkspace } from "src/context/workspace-context";
import type { SubjectRef } from "src/workspace/subjects";

/**
 * Opens a building block for a deck or a collection, or focuses the Tab that shows it
 *
 * @param ref the deck or collection
 *
 * @returns opens the block and answers with its Tab
 */
export function useOpenBlockFor(ref: SubjectRef): (block: string) => string {
    const { store } = useWorkspace();
    return useCallback(
        (block) => store.open({ block, subject: ref, params: {}, tail: "" }),
        [store, ref.kind, ref.area, ref.id],
    );
}
