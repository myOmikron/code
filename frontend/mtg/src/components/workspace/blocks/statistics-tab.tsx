import { CollectionStatisticsView } from "src/components/workspace/statistics/collection-statistics-view";
import { DeckStatisticsView } from "src/components/workspace/statistics/deck-statistics-view";
import { SubjectView } from "src/components/workspace/subject-view";
import { TabShaped } from "src/components/workspace/tab-shaped";

/**
 * What the deck or collection that was active last is made of, or the one the Tab is bound to, in
 * numbers, for everyone who sees it, laid out as the size of the Tab allows
 *
 * @returns the view
 */
export function StatisticsTab() {
    return (
        <TabShaped>
            <SubjectView
                deck={(open) => <DeckStatisticsView open={open} />}
                collection={(open) => <CollectionStatisticsView open={open} />}
            />
        </TabShaped>
    );
}
