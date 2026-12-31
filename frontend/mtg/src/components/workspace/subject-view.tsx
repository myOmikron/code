import { RectangleStackIcon } from "@heroicons/react/20/solid";
import { EmptyState } from "components";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { TabCollectionView } from "src/components/workspace/collection/tab-collection-view";
import { useTabCollection } from "src/components/workspace/collection/use-open-collection";
import type { ReadyCollection } from "src/components/workspace/collection/use-open-collection";
import { TabDeckView } from "src/components/workspace/deck/tab-deck-view";
import { useTabDeck } from "src/components/workspace/deck/use-open-deck";
import type { ReadyDeck } from "src/components/workspace/deck/use-open-deck";
import { useTabSubject } from "src/context/workspace-context";

/** The properties for {@link SubjectView} */
export type SubjectViewProps = {
    /** Shows the deck once it is read; the view starts afresh with another one */
    deck: (open: ReadyDeck) => ReactNode;
    /** Shows the collection once it is read; the view starts afresh with another one */
    collection: (open: ReadyCollection) => ReactNode;
};

/**
 * What a Tab for decks and collections alike shows: the one that was active last, or the one it is
 * bound to, or what stands in while there is none, while it is read or where it cannot be
 *
 * @returns the view
 */
export function SubjectView({ deck, collection }: SubjectViewProps) {
    const [t] = useTranslation("workspace");
    const kind = useTabSubject()?.kind;
    const openDeck = useTabDeck();
    const openCollection = useTabCollection();
    if (kind === undefined) {
        return (
            <EmptyState
                variant={"bare"}
                icon={<RectangleStackIcon />}
                title={t("heading.no-active-subject")}
                description={t("description.no-active-subject")}
            />
        );
    }
    if (kind === "collection") return <TabCollectionView tab={openCollection}>{collection}</TabCollectionView>;
    return <TabDeckView deck={openDeck}>{deck}</TabDeckView>;
}
