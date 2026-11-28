/**
 * The reader's Default printing order, as far as the frontend needs it.
 *
 * Everything that files a card by its name alone asks the service, which
 * applies the order itself. Only the card search shows printings straight
 * from Scryfall, so it has to ask Scryfall for the same one.
 */

import type { DefaultPrintingOrder } from "src/api/generated";
import type { ScryfallPrefer } from "src/utils/scryfall";

/**
 * The `prefer:` that makes a Scryfall search show the printing an order picks
 *
 * @param order the Default printing order
 *
 * @returns Scryfall's spelling of it
 */
export function preferOf(order: DefaultPrintingOrder): ScryfallPrefer {
    return order === "NewestFirst" ? "newest" : "eur-low";
}
