import { useCallback } from "react";
import { useTabId, useWorkspace } from "src/context/workspace-context";
import type { PickedCard } from "src/workspace/workspace-store";

/**
 * Picks a card in the Tab around the component and brings the card details into view, opening them
 * where there are none. Not on a phone, where they would take the place of the Tab.
 *
 * @returns shows the card and answers whether the card details are in view
 */
export function useShowCard(): (card: PickedCard) => boolean {
    const { store } = useWorkspace();
    const id = useTabId();
    return useCallback(
        (card) => {
            store.pick(id, card);
            if (!store.phone) store.revealPick(id, "card-details");
            return store.showsPick(id, "card-details");
        },
        [store, id],
    );
}
