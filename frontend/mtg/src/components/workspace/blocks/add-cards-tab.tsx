import { EyeIcon, PlusCircleIcon } from "@heroicons/react/20/solid";
import { EmptyState } from "components";
import { useTranslation } from "react-i18next";
import { CollectionAddCards } from "src/components/workspace/collection/collection-add-cards";
import { TabCollectionView } from "src/components/workspace/collection/tab-collection-view";
import { useTabCollection } from "src/components/workspace/collection/use-open-collection";
import { DeckAddCards } from "src/components/workspace/deck/deck-add-cards";
import { TabDeckView } from "src/components/workspace/deck/tab-deck-view";
import { useDeckActions } from "src/components/workspace/deck/use-deck-actions";
import { useTabDeck } from "src/components/workspace/deck/use-open-deck";
import type { ReadyDeck } from "src/components/workspace/deck/use-open-deck";
import { TabSubjectLine } from "src/components/workspace/tab-subject-line";
import { useTabSubject } from "src/context/workspace-context";
import { deckKey } from "src/workspace/deck/deck-key";

/**
 * Adds cards to the deck or collection that was active last, or to the one the Tab is bound to
 *
 * @returns the view
 */
export function AddCardsTab() {
    const [t] = useTranslation("workspace-cards");
    const subject = useTabSubject();
    const deck = useTabDeck();
    const collection = useTabCollection();
    if (subject === null) {
        return (
            <EmptyState
                variant={"bare"}
                icon={<PlusCircleIcon />}
                title={t("heading.no-add-target")}
                description={t("description.no-add-target")}
            />
        );
    }
    if (subject.kind === "collection") {
        return <TabCollectionView tab={collection}>{(open) => <CollectionAddCards open={open} />}</TabCollectionView>;
    }
    return <TabDeckView deck={deck}>{(open) => <DeckTarget key={deckKey(open.ref)} open={open} />}</TabDeckView>;
}

/** The properties for {@link DeckTarget} */
type DeckTargetProps = {
    /** The deck */
    open: ReadyDeck;
};

/**
 * A deck as the target, for a reader who may change it
 *
 * @returns the search, or why there is none
 */
function DeckTarget({ open }: DeckTargetProps) {
    const [t] = useTranslation("workspace-cards");
    const actions = useDeckActions(open);
    if (actions !== null) return <DeckAddCards open={open} actions={actions} />;
    return (
        <>
            <TabSubjectLine />
            <EmptyState
                variant={"bare"}
                icon={<EyeIcon />}
                title={t("heading.deck-read-only")}
                description={t("description.add-read-only")}
            />
        </>
    );
}
