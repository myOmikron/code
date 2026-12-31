import { AdvisorCockpit } from "src/components/workspace/advisor/advisor-cockpit";
import { AdvisorTab } from "src/components/workspace/advisor/advisor-tab";

/**
 * The goals of a deck and the shape it is measured against
 *
 * @returns the view
 */
export function DeckCockpitTab() {
    return <AdvisorTab>{(advisor) => <AdvisorCockpit advisor={advisor} />}</AdvisorTab>;
}
