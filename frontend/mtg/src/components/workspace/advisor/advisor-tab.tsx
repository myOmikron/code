import { Button, EmptyState } from "components";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { AdvisorLoading, OpenAdvisor } from "src/components/workspace/advisor/open-advisor";
import type { Advisor } from "src/components/workspace/advisor/use-advisor";
import { useTabDeck } from "src/components/workspace/deck/use-open-deck";
import { deckKey } from "src/workspace/deck/deck-key";

/** The properties for {@link AdvisorTab} */
export type AdvisorTabProps = {
    /** The view of the Tab, starting afresh with another deck */
    children: (advisor: Advisor) => ReactNode;
};

/**
 * What the advisor Tabs have in common: they open the deck the Tab shows, and say so where the
 * advisor has nothing to read in it
 *
 * @returns the view, or what stands in for it
 */
export function AdvisorTab({ children }: AdvisorTabProps) {
    const [t] = useTranslation("workspace");
    const [tg] = useTranslation();
    const deck = useTabDeck();

    if (deck?.state.status === "ready") {
        return (
            <OpenAdvisor key={deckKey(deck.ref)} open={{ ...deck.state, ref: deck.ref }}>
                {children}
            </OpenAdvisor>
        );
    }
    if (deck === null) {
        return (
            <EmptyState
                variant={"bare"}
                title={t("heading.advisor-no-deck")}
                description={t("description.advisor-no-deck")}
            />
        );
    }
    if (deck.state.status === "failed") {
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
    return <AdvisorLoading />;
}
