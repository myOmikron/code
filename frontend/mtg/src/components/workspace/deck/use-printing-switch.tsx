import { notify } from "components";
import { useState } from "react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Api } from "src/api/api";
import type { CollectionOverviewResponse, DeckCardResponse, SourcedStackResponse } from "src/api/generated";
import { DeckPrintingSwitchDialog } from "src/components/deck-printing-switch-dialog";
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

/** Another printing for a Deck entry, and the question that may come with it */
export type PrintingSwitch = {
    /** Changes the printing, asking first where copies of the old one lie in the Physical deck */
    pick: (card: DeckCardResponse, printing: Printing) => Promise<void>;
    /** The question where those copies go, to be rendered */
    dialog: ReactNode;
};

/**
 * Changes the printing of a Deck entry. Where copies of the old one lie in the Physical deck, it
 * asks where they go.
 *
 * @param deckUuid the deck's uuid
 * @param owner whether the reader owns the deck and its Physical deck
 * @param physical the Physical deck
 * @param actions the changes to the deck, `null` for a reader who may not edit it
 *
 * @returns the change and its question
 */
export function usePrintingSwitch(
    deckUuid: string,
    owner: boolean,
    physical: DeckPhysical,
    actions: DeckActions | null,
): PrintingSwitch {
    const [t] = useTranslation("deck");
    const [pending, setPending] = useState<PendingSwitch | null>(null);
    const [shelf, setShelf] = useState<Array<CollectionOverviewResponse>>([]);

    const pick = async (card: DeckCardResponse, printing: Printing) => {
        if (printing.id === card.printing) return;
        const sourcing = owner ? (physical.sourcing ?? (await physical.readSourcing())) : null;
        const stacks = (sourcing?.filed ?? []).filter((stack) => stack.printing === card.printing);
        if (stacks.length === 0) {
            actions?.setPrinting(card, printing);
            return;
        }
        setShelf(await readShelfCollections().catch(() => []));
        setPending({ card, printing, stacks });
    };

    const returnCopies = async (target: string | null) => {
        if (pending === null || actions === null) return;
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

    const dialog = (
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
                if (pending !== null) actions?.setPrinting(pending.card, pending.printing);
            }}
            onClose={() => setPending(null)}
        />
    );
    return { pick, dialog };
}

/**
 * The printings that lie in one of the account's collections, for marking them in a picker
 *
 * @param physical the Physical deck
 *
 * @returns their ids, `undefined` where that is not known
 */
export function ownedPrintings(physical: DeckPhysical): ReadonlySet<string> | undefined {
    return physical.sourcing === null
        ? undefined
        : new Set(physical.sourcing.candidates.map((candidate) => candidate.printing));
}
