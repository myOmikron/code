import { SubjectView } from "src/components/workspace/subject-view";
import { TabScroll } from "src/components/workspace/tab-scroll";
import { TabSubjectLine } from "src/components/workspace/tab-subject-line";
import { CollectionTagsView } from "src/components/workspace/tags/collection-tags-view";
import { DeckTagsView } from "src/components/workspace/tags/deck-tags-view";

/**
 * The tags of the deck or collection that was active last, or of the one the Tab is bound to
 *
 * @returns the view
 */
export function TagsTab() {
    return (
        <div className={"flex h-full flex-col"}>
            <TabSubjectLine />
            <TabScroll className={"flex-1"}>
                <div className={"p-4"}>
                    <SubjectView
                        deck={(open) => <DeckTagsView open={open} />}
                        collection={(open) => <CollectionTagsView open={open} />}
                    />
                </div>
            </TabScroll>
        </div>
    );
}
