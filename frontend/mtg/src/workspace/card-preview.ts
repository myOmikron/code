/** The card the Card preview shows: the one the pointer or the focus touched last */

import type { Printing } from "src/utils/scryfall";
import type { SubjectRef } from "src/workspace/subjects";
import type { WorkspaceStore } from "src/workspace/workspace-store";

/** A Deck entry or stack that was touched */
export type TouchedEntry = {
    from: "entry";
    /** The deck or collection it is in */
    subject: SubjectRef;
    /** The Deck entry or stack */
    uuid: string;
    /** The printing it held then, for once it is gone */
    printing: string;
    /** Whether the list shows its back */
    flipped: boolean;
};

/** A card that was touched and is in no deck or collection, such as a search hit */
export type TouchedPrinting = {
    from: "printing";
    /** The card */
    printing: Printing;
    /** Whether the list shows its back */
    flipped: boolean;
};

/** A card that was touched */
export type TouchedCard = TouchedEntry | TouchedPrinting;

/**
 * Whether two touches are of the same card showing the same side
 *
 * @param a one touch
 * @param b the other one
 *
 * @returns whether nothing changed between them
 */
function sameTouch(a: TouchedCard | null, b: TouchedCard): boolean {
    if (a === null || a.flipped !== b.flipped) return false;
    if (a.from === "entry") {
        return b.from === "entry" && a.uuid === b.uuid && a.printing === b.printing && a.subject.id === b.subject.id;
    }
    return b.from === "printing" && a.printing === b.printing;
}

/**
 * Keeps the card that was touched last. It stays until another one is touched, or until another deck
 * becomes the Active deck, unless the card is in that one.
 */
export class CardPreviewStore {
    private readonly listeners = new Set<() => void>();
    private touched: TouchedCard | null = null;

    /**
     * Listens to the card
     *
     * @param listener called after another card was touched
     *
     * @returns the way to stop listening
     */
    subscribe = (listener: () => void): (() => void) => {
        this.listeners.add(listener);
        return () => void this.listeners.delete(listener);
    };

    /** @returns the card touched last, the same object until that changes, `null` for none */
    getTouched = (): TouchedCard | null => this.touched;

    /**
     * Notes that a card was touched
     *
     * @param card the card
     */
    touch = (card: TouchedCard) => {
        if (!sameTouch(this.touched, card)) this.set(card);
    };

    /**
     * Follows the Active deck
     *
     * @param workspace the Workspace
     *
     * @returns the way to stop following
     */
    connect(workspace: WorkspaceStore): () => void {
        const active = () => workspace.getState().actives.deck?.id;
        let before = active();
        return workspace.subscribe(() => {
            const now = active();
            if (now === before) return;
            before = now;
            const { touched } = this;
            if (touched === null || (touched.from === "entry" && touched.subject.id === now)) return;
            this.set(null);
        });
    }

    /**
     * Takes another card over and tells every listener
     *
     * @param card the card, `null` for none
     */
    private set(card: TouchedCard | null) {
        this.touched = card;
        for (const listener of [...this.listeners]) listener();
    }
}
