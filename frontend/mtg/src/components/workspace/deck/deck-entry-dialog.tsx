import { Button } from "components";
import { useTranslation } from "react-i18next";
import type { DeckCardResponse, DeckZone } from "src/api/generated";
import { CardDetailDialog } from "src/components/card-detail-dialog";
import { useDeckLabels } from "src/components/deck-labels";
import { useEntryRows } from "src/components/workspace/deck/use-entry-rows";
import { usePrinting } from "src/components/workspace/use-printing";
import { finishOf } from "src/utils/deck-foil";
import type { Printing } from "src/utils/scryfall";
import { entryZones } from "src/workspace/deck/entry-zones";

/** The properties for {@link MoveToButtons} */
export type MoveToButtonsProps = {
    /** The Deck entry */
    card: DeckCardResponse;
    /** Its printing, `null` while it is not known */
    printing: Printing | null;
    /** The zones the format has */
    zones: Array<DeckZone>;
    /** Moves the Deck entry */
    onMoveTo: (card: DeckCardResponse, zone: DeckZone) => void;
};

/**
 * Moves a Deck entry to one of the other zones, to the commanders only where it can lead
 *
 * @returns the buttons
 */
export function MoveToButtons({ card, printing, zones, onMoveTo }: MoveToButtonsProps) {
    const [t] = useTranslation("deck");
    const labels = useDeckLabels();
    return entryZones(zones, card.zone, printing)
        .filter((zone) => zone !== card.zone)
        .map((zone) => (
            <Button key={zone} outline={true} onClick={() => onMoveTo(card, zone)}>
                {t("button.move-to", { zone: labels.zone(zone) })}
            </Button>
        ));
}

/** The properties for {@link DeckEntryDialog} */
export type DeckEntryDialogProps = {
    /** The Deck entry, `null` while the dialog is away */
    card: DeckCardResponse | null;
    /** The zones the format has */
    zones: Array<DeckZone>;
    /** Moves the Deck entry, left out where the deck is only looked at */
    onMoveTo?: (card: DeckCardResponse, zone: DeckZone) => void;
    /** Closes the dialog */
    onClose: () => void;
};

/**
 * One card of a deck in full
 *
 * @returns the dialog
 */
export function DeckEntryDialog({ card, zones, onMoveTo, onClose }: DeckEntryDialogProps) {
    const [tg] = useTranslation();
    const rowsOf = useEntryRows();
    const printing = usePrinting(card?.printing ?? null, card?.card) ?? null;

    return (
        <CardDetailDialog
            printing={printing}
            market={card?.card ?? null}
            finish={card === null ? undefined : finishOf(card)}
            details={card === null ? [] : rowsOf(card)}
            onClose={onClose}
            actions={
                card !== null &&
                onMoveTo !== undefined && (
                    <>
                        <MoveToButtons card={card} printing={printing} zones={zones} onMoveTo={onMoveTo} />
                        <Button plain={true} onClick={onClose}>
                            {tg("button.close")}
                        </Button>
                    </>
                )
            }
        />
    );
}
