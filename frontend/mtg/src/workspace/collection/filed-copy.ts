import { defaultFinish } from "src/utils/default-finish";
import { marketPriceCents } from "src/utils/prices";
import type { Printing } from "src/utils/scryfall";
import type { Copies } from "src/workspace/collection/collection-store";

/**
 * One copy of a card as it is filed unless the reader says otherwise: near mint, bought today
 *
 * @param printing the card
 *
 * @returns the copy
 */
export function filedCopy(printing: Printing): Copies {
    const finish = defaultFinish(printing.finishes);
    return {
        printing: printing.id,
        quantity: 1,
        condition: "NearMint",
        finish,
        signed: false,
        purchase_price_cents: marketPriceCents(printing, finish),
        acquired_at: null,
    };
}
