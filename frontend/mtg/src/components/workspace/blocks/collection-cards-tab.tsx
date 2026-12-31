import { CollectionCards } from "src/components/workspace/collection/collection-cards";
import { TabCollectionView } from "src/components/workspace/collection/tab-collection-view";
import { useTabCollection } from "src/components/workspace/collection/use-open-collection";

/**
 * The cards of a collection, to look at and to change
 *
 * @returns the view
 */
export function CollectionCardsTab() {
    return <TabCollectionView tab={useTabCollection()}>{(open) => <CollectionCards open={open} />}</TabCollectionView>;
}
