import { useCallback, useEffect, useSyncExternalStore } from "react";
import {
    useDescribeSubject,
    useTab,
    useTabGone,
    useTabId,
    useTabShown,
    useTabSubject,
    useWorkspace,
} from "src/context/workspace-context";
import { deckRights } from "src/utils/deck-rights";
import type { DeckState, OpenDeck } from "src/workspace/deck/deck-store";
import type { SubjectRef } from "src/workspace/subjects";

/** A deck as a Tab has it: how it is reached, and its state */
export type TabDeck = {
    /** The deck */
    ref: SubjectRef;
    /** Its state, shared with every other Tab of the deck */
    state: DeckState;
    /** Reads it again, after reading it failed */
    reload: () => Promise<void>;
};

/** A deck that is open, and how it is reached */
export type ReadyDeck = OpenDeck & {
    /** The deck */
    ref: SubjectRef;
};

/**
 * Opens a deck, or joins the Tabs that have it open: changes made in one show in all at once
 *
 * @param ref the deck, `null` for none
 *
 * @returns the deck, `null` for none
 */
export function useDeck(ref: SubjectRef | null): TabDeck | null {
    const { decks } = useWorkspace();
    const store = ref === null ? null : decks.of(ref);
    const subscribe = useCallback((listener: () => void) => store?.subscribe(listener) ?? (() => undefined), [store]);
    const state = useSyncExternalStore(subscribe, () => store?.getState() ?? null);
    return ref === null || store === null || state === null ? null : { ref, state, reload: store.reload };
}

/**
 * The deck the Tab around the component shows, its own or the active one for a following Tab.
 *
 * Also keeps the Tab in line with it: it names the Tab, drops the Tabs of a deck that is gone, and
 * moves them where the reader's role leads when that is another place.
 *
 * @returns the deck, `null` while a following Tab has none, or while a collection is active
 */
export function useTabDeck(): TabDeck | null {
    const { store, url, decks } = useWorkspace();
    const id = useTabId();
    const bound = (useTab()?.subject ?? null) !== null;
    const subject = useTabSubject();
    const gone = useTabGone();
    const deck = useDeck(subject?.kind === "deck" ? subject : null);

    const ref = deck?.ref ?? null;
    const shown = useTabShown();
    const opened = ref === null ? null : decks.of(ref);
    useEffect(() => (shown ? undefined : opened?.hide()), [shown, opened]);

    const state = deck?.state;
    const open = state?.status === "ready" ? state : null;
    useDescribeSubject(ref, open?.deck.name ?? null, open?.role ?? undefined);

    const isGone = state?.status === "gone";
    useEffect(() => {
        if (isGone) gone();
    }, [isGone, gone]);

    const role = open === null ? undefined : open.role;
    useEffect(() => {
        if (ref === null || role === undefined || (ref.area !== "own" && ref.area !== "collaborating")) return;
        if (role === null) {
            if (!bound) return;
            store.close([id]);
            url.openClassic(`/global/decks/${ref.id}/cards`);
            return;
        }
        const area = deckRights(role).edit ? "own" : "collaborating";
        if (area !== ref.area) store.relocate(ref, { ...ref, area });
    }, [store, url, id, bound, ref?.area, ref?.id, role]);

    return deck;
}
