import { Fragment } from "react";
import type { ReactNode } from "react";
import { NoActiveDeck } from "src/components/workspace/deck/no-active-deck";
import type { ReadyDeck, TabDeck } from "src/components/workspace/deck/use-open-deck";
import { TabLoading } from "src/components/workspace/tab-loading";
import { TabUnreadable } from "src/components/workspace/tab-unreadable";
import { deckKey } from "src/workspace/deck/deck-key";

/** The properties for {@link TabDeckView} */
export type TabDeckViewProps = {
    /** The deck of the Tab, `null` for none */
    deck: TabDeck | null;
    /** Shows the deck once it is read; the view starts afresh with another one */
    children: (open: ReadyDeck) => ReactNode;
};

/**
 * What a Tab shows of a deck, or what stands in while there is none, while it is read or where it
 * cannot be
 *
 * @returns the view
 */
export function TabDeckView({ deck, children }: TabDeckViewProps) {
    if (deck === null) return <NoActiveDeck />;
    const { ref, state, reload } = deck;
    if (state.status === "ready") return <Fragment key={deckKey(ref)}>{children({ ...state, ref })}</Fragment>;
    if (state.status === "failed") return <TabUnreadable onRetry={() => void reload()} />;
    return <TabLoading />;
}
