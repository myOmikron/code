import { Strong } from "components";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import type { DeckCardResponse, DeckTagResponse } from "src/api/generated";
import type { CardDetailProps } from "src/components/card-detail";
import { DeckPrintingPicker } from "src/components/deck-printing-picker";
import { DeckTagBadge, DeckTagPicker } from "src/components/deck-tag-picker";
import { CardDetailsView } from "src/components/workspace/card-details-view";
import { MoveToButtons } from "src/components/workspace/deck/deck-entry-dialog";
import { QuantityStepper } from "src/components/workspace/deck/deck-entry-parts";
import { useDeckActions } from "src/components/workspace/deck/use-deck-actions";
import type { DeckActions } from "src/components/workspace/deck/use-deck-actions";
import { useEntryRows } from "src/components/workspace/deck/use-entry-rows";
import { zonesOf } from "src/components/workspace/deck/use-deck-reading";
import type { ReadyDeck } from "src/components/workspace/deck/use-open-deck";
import { usePhysicalDeck } from "src/components/workspace/deck/use-physical-deck";
import { ownedPrintings, usePrintingSwitch } from "src/components/workspace/deck/use-printing-switch";
import { PrintingDetails } from "src/components/workspace/printing-details";
import { DeckTagManager } from "src/components/workspace/tags/deck-tag-manager";
import { usePrinting } from "src/components/workspace/use-printing";
import { DeckTagWritableContext } from "src/context/deck-tag-writable-context";
import { finishOf } from "src/utils/deck-foil";
import { tagWritable } from "src/utils/deck-rights";

/** The properties for {@link DeckCardDetails} */
export type DeckCardDetailsProps = {
    /** The deck */
    open: ReadyDeck;
    /** The Deck entry */
    card: DeckCardResponse;
};

/**
 * A card of a deck in full, with what the reader may change about it
 *
 * @returns the card
 */
export function DeckCardDetails({ open, card }: DeckCardDetailsProps) {
    const rowsOf = useEntryRows();
    const actions = useDeckActions(open);
    const details = rowsOf(card, <QuantityStepper card={card} onChange={actions?.setQuantity} />);
    if (actions !== null) return <EditedCard open={open} card={card} actions={actions} details={details} />;
    return (
        <PrintingDetails
            key={card.printing}
            printing={card.printing}
            market={card.card}
            finish={finishOf(card)}
            details={details}
        >
            <CardTags open={open} card={card} />
        </PrintingDetails>
    );
}

/** The properties for {@link EditedCard} */
type EditedCardProps = DeckCardDetailsProps & {
    /** The changes to the deck */
    actions: DeckActions;
    /** The rows about the Deck entry */
    details: CardDetailProps["details"];
};

/**
 * A card of a deck the reader edits: another printing goes into the deck
 *
 * @returns the card
 */
function EditedCard({ open, card, actions, details }: EditedCardProps) {
    const { ref, rights, deck } = open;
    const physical = usePhysicalDeck(open, false);
    const change = usePrintingSwitch(ref.id, rights.owner, physical, actions);
    const printing = usePrinting(card.printing, card.card);
    return (
        <CardDetailsView printing={printing} market={card.card} finish={finishOf(card)} details={details}>
            <CardTags open={open} card={card} actions={actions} />
            <div className={"flex flex-wrap gap-2"}>
                <MoveToButtons
                    card={card}
                    printing={printing ?? null}
                    zones={zonesOf(deck.format)}
                    onMoveTo={actions.moveTo}
                />
            </div>
            {card.card != null && (
                <DeckPrintingPicker
                    name={card.card.name}
                    current={card.printing}
                    owned={ownedPrintings(physical)}
                    inTab={true}
                    onPick={(next) => void change.pick(card, next)}
                />
            )}
            {change.dialog}
        </CardDetailsView>
    );
}

/** The properties for {@link CardTags} */
type CardTagsProps = DeckCardDetailsProps & {
    /** The changes to the deck, left out where it is only looked at */
    actions?: DeckActions;
};

/**
 * The tags on a card, with the way to change them
 *
 * @returns the tags, nothing where there are none to see or to put on
 */
function CardTags({ open, card, actions }: CardTagsProps) {
    const [t] = useTranslation("deck");
    const { tags, rights } = open;
    const [managing, setManaging] = useState(false);
    const writable = useCallback((tag: DeckTagResponse) => tagWritable(rights, tag), [rights]);
    const assigned = tags.filter((tag) => card.tags.includes(tag.uuid));
    if (assigned.length === 0 && actions === undefined) return null;
    return (
        <div data-card-tags={true} className={"flex flex-col gap-2"}>
            <Strong className={"text-xs"}>{t("label.tags")}</Strong>
            <div className={"flex flex-wrap items-center gap-1.5"}>
                {assigned.map((tag) => (
                    <DeckTagBadge key={tag.uuid} tag={tag} />
                ))}
                {actions !== undefined && (
                    <DeckTagWritableContext value={writable}>
                        <DeckTagPicker
                            tags={tags}
                            assigned={card.tags}
                            onToggle={(tag, on) => actions.toggleTag(card, tag, on)}
                            onManage={() => setManaging(true)}
                        />
                    </DeckTagWritableContext>
                )}
            </div>
            {actions !== undefined && (
                <DeckTagManager deck={open} actions={actions} open={managing} onClose={() => setManaging(false)} />
            )}
        </div>
    );
}
