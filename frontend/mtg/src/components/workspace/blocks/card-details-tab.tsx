import { IdentificationIcon } from "@heroicons/react/20/solid";
import { EmptyState } from "components";
import { useTranslation } from "react-i18next";
import { CollectionCardDetails } from "src/components/workspace/collection/collection-card-details";
import { TabCollectionView } from "src/components/workspace/collection/tab-collection-view";
import { useTabCollection } from "src/components/workspace/collection/use-open-collection";
import type { TabCollection } from "src/components/workspace/collection/use-open-collection";
import { DeckCardDetails } from "src/components/workspace/deck/deck-card-details";
import { TabDeckView } from "src/components/workspace/deck/tab-deck-view";
import { useTabDeck } from "src/components/workspace/deck/use-open-deck";
import type { TabDeck } from "src/components/workspace/deck/use-open-deck";
import { PrintingDetails } from "src/components/workspace/printing-details";
import { TabScroll } from "src/components/workspace/tab-scroll";
import { TabSubjectLine } from "src/components/workspace/tab-subject-line";
import { usePickedCard, useTabSubject } from "src/context/workspace-context";
import { deckKey } from "src/workspace/deck/deck-key";
import { pickedEntry } from "src/workspace/deck/picked-entry";
import type { PickedCard } from "src/workspace/workspace-store";

/**
 * The card picked last, in the active deck or collection or in the card search
 *
 * @returns the view
 */
export function CardDetailsTab() {
    const [t] = useTranslation("workspace");
    const kind = useTabSubject()?.kind;
    const picked = usePickedCard();
    const deck = useTabDeck();
    const collection = useTabCollection();
    return (
        <div className={"flex h-full flex-col"}>
            <TabSubjectLine />
            <TabScroll className={"flex-1"}>
                {picked === null ? (
                    <EmptyState
                        variant={"bare"}
                        icon={<IdentificationIcon />}
                        title={t("heading.no-card")}
                        description={t("description.card-details-empty")}
                    />
                ) : kind === "deck" && picked.entry !== null ? (
                    <PickedDeckCard deck={deck} picked={picked} />
                ) : kind === "collection" && picked.entry !== null ? (
                    <PickedStack collection={collection} uuid={picked.entry} printing={picked.printing} />
                ) : (
                    <PrintingDetails key={picked.printing} printing={picked.printing} />
                )}
            </TabScroll>
        </div>
    );
}

/** The properties for {@link PickedStack} */
type PickedStackProps = {
    /** The collection */
    collection: TabCollection | null;
    /** The stack that was picked */
    uuid: string;
    /** The printing it held then */
    printing: string;
};

/**
 * A stack picked in a collection, as the collection has it now
 *
 * @returns the card, without the collection's part once the stack is gone
 */
function PickedStack({ collection, uuid, printing }: PickedStackProps) {
    return (
        <TabCollectionView tab={collection}>
            {(open) => <CollectionCardDetails key={uuid} open={open} uuid={uuid} printing={printing} />}
        </TabCollectionView>
    );
}

/** The properties for {@link PickedDeckCard} */
type PickedDeckCardProps = {
    /** The deck */
    deck: TabDeck | null;
    /** The card, picked in the deck */
    picked: PickedCard;
};

/**
 * A card picked in a deck, as the deck has it now
 *
 * @returns the card, without the deck's part once it left the deck
 */
function PickedDeckCard({ deck, picked }: PickedDeckCardProps) {
    return (
        <TabDeckView deck={deck}>
            {(open) => {
                const card = pickedEntry(open.cards, picked);
                return card === null ? (
                    <PrintingDetails key={picked.printing} printing={picked.printing} />
                ) : (
                    <DeckCardDetails key={`${deckKey(open.ref)}:${picked.entry}`} open={open} card={card} />
                );
            }}
        </TabDeckView>
    );
}
