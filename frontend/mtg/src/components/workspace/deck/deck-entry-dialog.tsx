import { Button } from "components";
import { useTranslation } from "react-i18next";
import type { DeckCardResponse, DeckZone } from "src/api/generated";
import { CardDetailDialog } from "src/components/card-detail-dialog";
import { useDeckLabels } from "src/components/deck-labels";
import { usePrinting } from "src/components/workspace/use-printing";
import { canBeCommander } from "src/utils/commander";
import { formatCurrency } from "src/utils/format";
import type { Printing } from "src/utils/scryfall";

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
    return zones
        .filter(
            (zone) => zone !== card.zone && (zone !== "Commander" || (printing !== null && canBeCommander(printing))),
        )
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
    const [t] = useTranslation("deck");
    const [tg] = useTranslation();
    const labels = useDeckLabels();
    const printing = usePrinting(card?.printing ?? null, card?.card) ?? null;
    const price = card?.card?.price_eur_cents ?? null;

    return (
        <CardDetailDialog
            printing={printing}
            market={card?.card ?? null}
            details={
                card === null
                    ? []
                    : [
                          { label: t("label.quantity"), value: card.quantity },
                          { label: t("label.zone"), value: labels.zone(card.zone) },
                          ...(price === null
                              ? []
                              : [{ label: t("label.value"), value: formatCurrency((price * card.quantity) / 100) }]),
                      ]
            }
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
