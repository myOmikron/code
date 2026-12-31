import { AdvisorCombos } from "src/components/workspace/advisor/advisor-combos";
import { AdvisorTab } from "src/components/workspace/advisor/advisor-tab";

/**
 * The combos and lines of a deck
 *
 * @returns the view
 */
export function DeckCombosTab() {
    return <AdvisorTab>{(advisor) => <AdvisorCombos advisor={advisor} />}</AdvisorTab>;
}
