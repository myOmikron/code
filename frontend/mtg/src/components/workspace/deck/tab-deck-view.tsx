import { Button, EmptyState, Skeleton } from "components";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import type { ReadyDeck, TabDeck } from "src/components/workspace/deck/use-open-deck";

/** The properties for {@link TabDeckView} */
export type TabDeckViewProps = {
    /** The deck, `null` while the Tab closes */
    deck: TabDeck | null;
    /** Shows the deck once it is read */
    children: (open: ReadyDeck) => ReactNode;
};

/**
 * What a Tab shows of a deck, or what stands in while the deck is read or cannot be
 *
 * @returns the view
 */
export function TabDeckView({ deck, children }: TabDeckViewProps) {
    const [t] = useTranslation("workspace");
    const [tg] = useTranslation();
    if (deck?.state.status === "ready") return children({ ...deck.state, ref: deck.ref });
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
