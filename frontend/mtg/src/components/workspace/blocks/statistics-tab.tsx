import { CollectionStatisticsView } from "src/components/workspace/statistics/collection-statistics-view";
import { DeckStatisticsView } from "src/components/workspace/statistics/deck-statistics-view";
import { SubjectView } from "src/components/workspace/subject-view";

/**
 * What the deck or collection that was active last is made of, or the one the Tab is bound to, in
 * numbers, for everyone who sees it
 *
 * @returns the view
 */
export function StatisticsTab() {
    return (
        <SubjectView
            deck={(open) => <DeckStatisticsView open={open} />}
            collection={(open) => <CollectionStatisticsView open={open} />}
        />
    );
}
