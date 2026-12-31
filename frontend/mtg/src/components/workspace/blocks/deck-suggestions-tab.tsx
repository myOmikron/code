import { AdvisorSuggestions } from "src/components/workspace/advisor/advisor-suggestions";
import { AdvisorTab } from "src/components/workspace/advisor/advisor-tab";

/**
 * What the advisor would change about a deck
 *
 * @returns the view
 */
export function DeckSuggestionsTab() {
    return <AdvisorTab>{(advisor) => <AdvisorSuggestions advisor={advisor} />}</AdvisorTab>;
}
