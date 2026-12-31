import { Button } from "components";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import type { DeckCardResponse, DeckZone } from "src/api/generated";
import { CardDetailDialog } from "src/components/card-detail-dialog";
import { useDeckLabels } from "src/components/deck-labels";
import { canBeCommander } from "src/utils/commander";
import { formatCurrency } from "src/utils/format";
import { provisionalPrinting } from "src/utils/provisional-printing";
import { resolvePrintings } from "src/utils/scryfall";
import type { Printing } from "src/utils/scryfall";

/**
 * Looks up the printing of a Deck entry
 *
 * @param card the Deck entry, `null` for none
 *
 * @returns the printing: what the Deck entry already says, then the full record
 */
export function useEntryPrinting(card: DeckCardResponse | null): Printing | null {
    const [found, setFound] = useState<Printing | null>(null);
    const printing = card?.printing ?? null;

    useEffect(() => {
        if (printing === null) return;
        let gone = false;
        void resolvePrintings([printing]).then((resolved) => {
            const full = resolved.get(printing);
            if (!gone && full !== undefined) setFound(full);
        });
        return () => {
            gone = true;
        };
    }, [printing]);

    if (card === null) return null;
    if (found !== null && found.id === card.printing) return found;
    return card.card == null ? null : provisionalPrinting(card.printing, card.card);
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
    const printing = useEntryPrinting(card);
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
                        {zones
                            .filter(
                                (zone) =>
                                    zone !== card.zone &&
                                    (zone !== "Commander" || (printing !== null && canBeCommander(printing))),
                            )
                            .map((zone) => (
                                <Button key={zone} outline={true} onClick={() => onMoveTo(card, zone)}>
                                    {t("button.move-to", { zone: labels.zone(zone) })}
                                </Button>
                            ))}
                        <Button plain={true} onClick={onClose}>
                            {tg("button.close")}
                        </Button>
                    </>
                )
            }
        />
    );
}
