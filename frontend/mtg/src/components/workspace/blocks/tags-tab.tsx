import { SubjectView } from "src/components/workspace/subject-view";
import { TabShaped } from "src/components/workspace/tab-shaped";
import { CollectionTagsView } from "src/components/workspace/tags/collection-tags-view";
import { DeckTagsView } from "src/components/workspace/tags/deck-tags-view";

/**
 * The tags of the deck or collection that was active last, or of the one the Tab is bound to, laid
 * out as the size of the Tab allows
 *
 * @returns the view
 */
export function TagsTab() {
    return (
        <TabShaped>
            <SubjectView
                deck={(open) => <DeckTagsView open={open} />}
                collection={(open) => <CollectionTagsView open={open} />}
            />
        </TabShaped>
    );
}
