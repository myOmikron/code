import { useState } from "react";
import { useTranslation } from "react-i18next";
import { CardSearchPanel } from "src/components/card-search-panel";
import type { CardSearchPanelProps } from "src/components/card-search-panel";
import { TabDeckView } from "src/components/workspace/deck/tab-deck-view";
import { useDeckReading } from "src/components/workspace/deck/use-deck-reading";
import { useTabDeck } from "src/components/workspace/deck/use-open-deck";
import type { ReadyDeck } from "src/components/workspace/deck/use-open-deck";
import { useSearchConstraints } from "src/components/workspace/deck/use-search-constraints";
import { HitActions } from "src/components/workspace/hit-actions";
import { TabScroll } from "src/components/workspace/tab-scroll";
import { TabSubjectLine } from "src/components/workspace/tab-subject-line";
import { useTabActive, useTabId, useTabView, useWorkspace } from "src/context/workspace-context";
import { copiesOf } from "src/utils/deck-entry";
import { preferOf } from "src/utils/default-printing";
import type { Printing } from "src/utils/scryfall";
import { useDefaultPrintingOrder } from "src/utils/use-default-printing-order";
import { isShown } from "src/workspace/arrangement";
import { deckKey } from "src/workspace/deck/deck-key";

/**
 * Searches all cards. With a deck active the search keeps to what the deck may play, which each of
 * its marks switches off.
 *
 * @returns the view
 */
export function CardSearchTab() {
    const deck = useTabDeck();
    return (
        <div className={"flex h-full flex-col"}>
            <TabSubjectLine />
            <TabScroll className={"flex-1"}>
                <div className={"px-4 pb-4"}>
                    {deck === null || deck.state.status === "gone" || deck.state.status === "failed" ? (
                        <CardSearch />
                    ) : (
                        <TabDeckView deck={deck}>
                            {(open) => <DeckCardSearch key={deckKey(open.ref)} open={open} />}
                        </TabDeckView>
                    )}
                </div>
            </TabScroll>
        </div>
    );
}

/** The properties for {@link DeckCardSearch} */
type DeckCardSearchProps = {
    /** The deck */
    open: ReadyDeck;
};

/**
 * The search for a deck, which marks what the deck holds already
 *
 * @returns the search
 */
function DeckCardSearch({ open }: DeckCardSearchProps) {
    const constraints = useSearchConstraints(open, useDeckReading(open), "Main");
    return <CardSearch constraints={constraints} countOf={(printing) => copiesOf(open.cards, null, printing)} />;
}

/**
 * The search itself: a hit shows in the card details, and can be dragged or sent to a deck
 *
 * @returns the search
 */
function CardSearch(held: Pick<CardSearchPanelProps, "constraints" | "countOf">) {
    const [t] = useTranslation("workspace-cards");
    const { store } = useWorkspace();
    const id = useTabId();
    const { order } = useDefaultPrintingOrder();
    const [query, setQuery] = useTabView("query", "");
    const [off, setOff] = useTabView<Array<string>>("off", []);
    const active = useTabActive();
    const [autoFocus] = useState(active);

    const show = (printing: Printing) => {
        store.pick(id, { printing: printing.id, name: printing.name, entry: null });
        if (store.showsPick(id, "card-details")) return;
        store.openBlock("card-details");
        if (isShown(store.getState().arrangement, id)) store.focus(id);
    };

    return (
        <HitActions>
            {(hits) => (
                <CardSearchPanel
                    {...held}
                    {...hits}
                    inTab={true}
                    stickySearch={true}
                    hideInfoOnMobile={true}
                    info={t("description.search-syntax")}
                    unique={"cards"}
                    prefer={preferOf(order)}
                    autoFocus={autoFocus}
                    initialQuery={query}
                    onQueryChange={setQuery}
                    initialOff={off}
                    onChangeOff={setOff}
                    onPick={show}
                    pickLabel={(printing) => t("accessibility.show-card", { name: printing.name })}
                />
            )}
        </HitActions>
    );
}
