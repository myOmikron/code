import type { DeckCardResponse } from "src/api/generated";
import { PrintingDialog } from "src/components/printing-dialog";
import type { DeckActions } from "src/components/workspace/deck/use-deck-actions";
import { ownedPrintings, usePrintingSwitch } from "src/components/workspace/deck/use-printing-switch";
import type { DeckPhysical } from "src/utils/use-deck-physical";

/** The properties for {@link DeckPrinting} */
export type DeckPrintingProps = {
    /** The deck's uuid */
    deckUuid: string;
    /** The Deck entry whose printing is picked, `null` for none */
    card: DeckCardResponse | null;
    /** Whether the reader owns the deck and its Physical deck */
    owner: boolean;
    /** The Physical deck */
    physical: DeckPhysical;
    /** The changes to the deck */
    actions: DeckActions;
    /** Closes the picker */
    onClose: () => void;
};

/**
 * Picks another printing for a Deck entry
 *
 * @returns the dialogs
 */
export function DeckPrinting({ deckUuid, card, owner, physical, actions, onClose }: DeckPrintingProps) {
    const change = usePrintingSwitch(deckUuid, owner, physical, actions);
    return (
        <>
            <PrintingDialog
                owned={ownedPrintings(physical)}
                card={card?.card == null ? null : { name: card.card.name, printing: card.printing }}
                onPick={(printing) => {
                    onClose();
                    if (card !== null) void change.pick(card, printing);
                }}
                onClose={onClose}
            />
            {change.dialog}
        </>
    );
}
