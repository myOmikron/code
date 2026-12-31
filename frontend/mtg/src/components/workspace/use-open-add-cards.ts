import { useOpenBlockFor } from "src/components/workspace/use-open-block-for";
import { useWorkspace } from "src/context/workspace-context";
import type { SubjectRef } from "src/workspace/subjects";

/**
 * Opens the card search that adds to a deck or collection, and puts the cursor into its field. On a
 * phone that would bring up the keyboard, so it is left out there.
 *
 * @param ref the deck or collection
 *
 * @returns opens the search and answers with its Tab
 */
export function useOpenAddCards(ref: SubjectRef): () => string {
    const { store } = useWorkspace();
    const openBlock = useOpenBlockFor(ref);
    return () => {
        const adding = openBlock("add-cards");
        if (!store.phone) {
            requestAnimationFrame(() => {
                document.querySelector<HTMLInputElement>(`[data-tab="${adding}"] input[type="search"]`)?.focus();
            });
        }
        return adding;
    };
}
