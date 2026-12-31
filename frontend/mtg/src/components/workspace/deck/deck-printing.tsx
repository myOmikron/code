import { notify } from "components";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Api } from "src/api/api";
import type { CollectionOverviewResponse, DeckCardResponse, SourcedStackResponse } from "src/api/generated";
import { DeckPrintingSwitchDialog } from "src/components/deck-printing-switch-dialog";
import { PrintingDialog } from "src/components/printing-dialog";
import type { DeckActions } from "src/components/workspace/deck/use-deck-actions";
import type { Printing } from "src/utils/scryfall";
import { readShelfCollections } from "src/utils/shelf-collections";
import type { DeckPhysical } from "src/utils/use-deck-physical";

/** A change of printing that waits for an answer about the copies in the Physical deck */
type PendingSwitch = {
    /** The Deck entry */
    card: DeckCardResponse;
    /** The printing it is to have */
    printing: Printing;
    /** The copies of the old printing in the Physical deck */
    stacks: Array<SourcedStackResponse>;
};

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
 * Picks another printing for a Deck entry. Where copies of the old one lie in the Physical deck,
 * it asks where they go.
 *
 * @returns the dialogs
 */
export function DeckPrinting({ deckUuid, card, owner, physical, actions, onClose }: DeckPrintingProps) {
    const [t] = useTranslation("deck");
    const [pending, setPending] = useState<PendingSwitch | null>(null);
    const [shelf, setShelf] = useState<Array<CollectionOverviewResponse>>([]);
    const picking = card !== null;

    useEffect(() => {
        if (!picking || !owner) return;
        let gone = false;
        void readShelfCollections().then((collections) => {
            if (!gone) setShelf(collections);
        });
        return () => {
            gone = true;
        };
    }, [picking, owner]);

    const pick = async (entry: DeckCardResponse, printing: Printing) => {
        onClose();
        if (printing.id === entry.printing) return;
        const sourcing = owner ? (physical.sourcing ?? (await physical.readSourcing())) : null;
        const stacks = (sourcing?.filed ?? []).filter((stack) => stack.printing === entry.printing);
        if (stacks.length > 0) setPending({ card: entry, printing, stacks });
        else actions.setPrinting(entry, printing);
    };

    const returnCopies = async (target: string | null) => {
        if (pending === null) return;
        setPending(null);
        const returned = await actions.write(async () => {
            for (const stack of pending.stacks) {
                await Api.decks.sourcing.returnCards(deckUuid, stack.uuid, stack.quantity, target);
            }
        });
        if (!returned) return;
        notify.success(t("toast.printing-returned"));
        actions.setPrinting(pending.card, pending.printing);
    };

    return (
        <>
            <PrintingDialog
                owned={
                    physical.sourcing === null
                        ? undefined
                        : new Set(physical.sourcing.candidates.map((candidate) => candidate.printing))
                }
                card={card?.card == null ? null : { name: card.card.name, printing: card.printing }}
                onPick={(printing) => {
                    if (card !== null) void pick(card, printing);
                }}
                onClose={onClose}
            />
            <DeckPrintingSwitchDialog
                change={
                    pending === null
                        ? null
                        : {
                              name: pending.card.card?.name ?? pending.printing.name,
                              to: `${pending.printing.setCode} ${pending.printing.collectorNumber}`,
                              stacks: pending.stacks,
                          }
                }
                collections={shelf}
                busy={false}
                onReturn={(target) => void returnCopies(target)}
                onKeep={() => {
                    setPending(null);
                    if (pending !== null) actions.setPrinting(pending.card, pending.printing);
                }}
                onClose={() => setPending(null)}
            />
        </>
    );
}
