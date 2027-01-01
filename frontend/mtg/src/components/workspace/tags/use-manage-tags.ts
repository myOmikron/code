import { useCallback } from "react";
import { useTabId, useWorkspace } from "src/context/workspace-context";

/** Names whether a tags Tab shows the tag manager in what the Tab keeps about its view */
export const MANAGING_TAGS = "managing";

/**
 * Opens the tags Tab of the deck or collection around the component with the tag manager in it, and
 * puts the cursor into the field for a new tag. On a phone that would bring up the keyboard, so it
 * is left out there.
 *
 * @returns opens the tag manager
 */
export function useManageTags(): () => void {
    const { store } = useWorkspace();
    const id = useTabId();
    return useCallback(() => {
        const tags = store.openBlock("tags", { about: store.subjectOf(id) });
        store.setView(tags, MANAGING_TAGS, true);
        if (store.phone) return;
        requestAnimationFrame(() => {
            document.querySelector<HTMLInputElement>(`[data-tab="${tags}"] [data-tag-manager] input`)?.focus();
        });
    }, [store, id]);
}
