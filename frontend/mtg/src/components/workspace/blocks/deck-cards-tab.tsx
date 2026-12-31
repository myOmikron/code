import { EmptyState, Button, Skeleton } from "components";
import { useTranslation } from "react-i18next";
import { DeckCards } from "src/components/workspace/deck/deck-cards";
import { useTabDeck } from "src/components/workspace/deck/use-open-deck";
import { deckKey } from "src/workspace/deck/deck-key";

/**
 * The cards of a deck: to look at, and to build for a reader who may
 *
 * @returns the view
 */
export function DeckCardsTab() {
    const [t] = useTranslation("workspace");
    const [tg] = useTranslation();
    const deck = useTabDeck();

    if (deck?.state.status === "ready") {
        return <DeckCards key={deckKey(deck.ref)} open={{ ...deck.state, ref: deck.ref }} />;
    }
    if (deck?.state.status === "failed") {
        return (
            <EmptyState
                title={t("heading.deck-unreadable")}
                description={t("description.deck-unreadable")}
                action={
                    <Button outline={true} onClick={() => void deck.reload()}>
                        {tg("button.try-again")}
                    </Button>
                }
            />
        );
    }
    return (
        <div className={"flex flex-col gap-3 p-4"} aria-busy={true}>
            <Skeleton variant={"text"} width={"40%"} />
            <Skeleton variant={"card"} />
        </div>
    );
}
