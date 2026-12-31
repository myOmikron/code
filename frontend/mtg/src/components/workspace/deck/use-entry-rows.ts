import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import type { DeckCardResponse } from "src/api/generated";
import type { CardDetailProps } from "src/components/card-detail";
import { useDeckLabels } from "src/components/deck-labels";
import { priceOf } from "src/utils/deck-foil";
import { formatCurrency } from "src/utils/format";

/**
 * The rows that say about a card what only its Deck entry knows: copies, zone and what they are worth
 *
 * @returns makes the rows of a Deck entry; `quantity` stands in for the plain number of copies
 */
export function useEntryRows(): (
    card: DeckCardResponse,
    quantity?: ReactNode,
) => NonNullable<CardDetailProps["details"]> {
    const [t] = useTranslation("deck");
    const labels = useDeckLabels();
    return (card, quantity = card.quantity) => {
        const price = priceOf(card);
        const worth = price === null ? null : formatCurrency((price * card.quantity) / 100);
        return [
            { label: t("label.quantity"), value: quantity },
            { label: t("label.zone"), value: labels.zone(card.zone) },
            ...(worth === null ? [] : [{ label: t("label.value"), value: worth }]),
        ];
    };
}
