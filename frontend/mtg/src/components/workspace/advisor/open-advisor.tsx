import { EmptyState, Skeleton } from "components";
import { MotionConfig } from "motion/react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useAdvisor } from "src/components/workspace/advisor/use-advisor";
import type { Advisor } from "src/components/workspace/advisor/use-advisor";
import type { ReadyDeck } from "src/components/workspace/deck/use-open-deck";
import { TabScroll } from "src/components/workspace/tab-scroll";
import { ADVISOR_MAX_CARDS, advisorAccepts } from "src/utils/deck-advisor";

/**
 * Stands in for the view while the deck or its settings are read
 *
 * @returns the placeholder
 */
export function AdvisorLoading() {
    return (
        <div className={"flex flex-col gap-3 p-4"} aria-busy={true}>
            <Skeleton variant={"text"} width={"40%"} />
            <Skeleton variant={"card"} />
        </div>
    );
}

/** The properties for {@link OpenAdvisor} */
export type OpenAdvisorProps = {
    /** The deck */
    open: ReadyDeck;
    /** The view of the Tab */
    children: (advisor: Advisor) => ReactNode;
};

/**
 * The advisor of an open deck, where it can read it
 *
 * @returns the view, or why there is none
 */
export function OpenAdvisor({ open, children }: OpenAdvisorProps) {
    const [t] = useTranslation("advisor");
    const advisor = useAdvisor(open);
    const { entries } = advisor.query.deck;

    const refusal =
        open.edit === null
            ? { title: t("heading.advisor-not-yours"), description: t("description.advisor-not-yours") }
            : open.deck.format !== "commander"
              ? { title: t("heading.commander-only"), description: t("description.commander-only") }
              : entries.length === 0
                ? { title: t("heading.empty-deck"), description: t("description.empty-deck") }
                : !advisorAccepts(advisor.query.deck)
                  ? {
                        title: t("heading.deck-too-large"),
                        description: t("description.deck-too-large", { count: entries.length, max: ADVISOR_MAX_CARDS }),
                    }
                  : null;
    if (refusal !== null) return <EmptyState variant={"bare"} {...refusal} />;
    if (!advisor.ready) return <AdvisorLoading />;
    return (
        <MotionConfig reducedMotion={"user"} transition={{ type: "spring", duration: 0.3, bounce: 0 }}>
            <TabScroll>
                <div className={"flex flex-col gap-6 p-4 @2xl:p-6"}>{children(advisor)}</div>
            </TabScroll>
        </MotionConfig>
    );
}
