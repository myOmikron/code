/**
 * The card that is being dragged. The browser hides what a drag carries until it is dropped, so that
 * the places a card may go to read it from here. There is one pointer, hence one card.
 */

import type { HeldCard } from "src/workspace/card-drop";

let held: HeldCard | null = null;
let shown: HeldCard | null = null;
let telling: ReturnType<typeof setTimeout> | null = null;
const listeners = new Set<() => void>();

/**
 * Changes the card everybody knows about
 *
 * @param card the card, `null` for none
 */
function tell(card: HeldCard | null) {
    if (telling !== null) clearTimeout(telling);
    telling = null;
    if (shown === card) return;
    shown = card;
    for (const listener of [...listeners]) listener();
}

/** The card being dragged */
export const cardDrag = {
    /** @returns the card, `null` while none is dragged */
    held: (): HeldCard | null => held,

    /** @returns the card listeners were told about, `null` while none is dragged */
    shown: (): HeldCard | null => shown,

    /**
     * Listens to a drag beginning and ending
     *
     * @param listener called after a change of `shown`
     *
     * @returns the way to stop listening
     */
    subscribe: (listener: () => void): (() => void) => {
        listeners.add(listener);
        return () => void listeners.delete(listener);
    },

    /**
     * Picks a card up. Listeners hear of it a moment later: a page that changes while the drag starts
     * makes Chromium give the drag up.
     *
     * @param card the card
     */
    start: (card: HeldCard) => {
        if (telling !== null) clearTimeout(telling);
        held = card;
        telling = setTimeout(() => tell(card));
    },

    /** Lets go of the card, wherever that was */
    end: () => {
        held = null;
        tell(null);
    },
};
