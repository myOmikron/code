import type { ReactNode } from "react";
import { OpenAdvisor } from "src/components/workspace/advisor/open-advisor";
import type { Advisor } from "src/components/workspace/advisor/use-advisor";
import { DeckTab } from "src/components/workspace/deck/deck-tab";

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
    return <DeckTab>{(open) => <OpenAdvisor open={open}>{children}</OpenAdvisor>}</DeckTab>;
}
