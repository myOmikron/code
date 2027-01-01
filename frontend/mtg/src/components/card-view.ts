/**
 * The shapes a collection can be looked at in.
 *
 * A collection gets read for different reasons, and no single row suits all of
 * them. Picking out a card by its art wants pictures; checking what a box is
 * worth wants numbers; sorting through a trade binder wants both at once. The
 * views differ in what they spend the width on, not in what they can do.
 */

import type { DeckTagResponse, EntrySort, ListedEntryResponse } from "src/api/generated";
import type { MenuAt } from "src/components/context-menu";
import { unitPriceCents } from "src/utils/prices";

/**
 * What every view is handed.
 *
 * The same set for every layout, so switching between them changes the layout and
 * nothing about what can be done from it.
 */
export type CardViewProps = {
    /** The stacks on this page, already resolved against pending edits */
    entries: ListedEntryResponse[];
    /** Opens a stack's dialog */
    onInspect: (entry: ListedEntryResponse) => void;
    /** Whether a card shows its back, left out where the view keeps that itself */
    isFlipped?: (entry: ListedEntryResponse) => boolean;
    /** Turns a card over, left out where the view keeps that itself */
    onFlip?: (entry: ListedEntryResponse) => void;
    /** Records a new count, or asks to delete when it would drop below one. Left out for a read-only view */
    onChangeQuantity?: (entry: ListedEntryResponse, quantity: number) => void;
    /** Asks to remove a stack. Left out for a read-only view */
    onDelete?: (entry: ListedEntryResponse) => void;
    /** The stack currently being written, which cannot be deleted twice */
    busy?: string | null;
    /** Opens the page's menu on a stack, at a point. Left out for a read-only view */
    onMenu?: (entry: ListedEntryResponse, at: MenuAt) => void;
    /**
     * Whether what the cards are worth is shown, `true` unless said otherwise.
     *
     * Off for somebody else's collection: a listing that prices every row
     * prices the shelf, which is a figure about its owner rather than about the
     * cards. Those endpoints hand over unpriced cards anyway — this is what
     * keeps the columns and labels from standing there empty.
     */
    prices?: boolean;
    /** What the page is ordered by, so a view can mark the column */
    sort: EntrySort;
    /** Whether that order is reversed */
    descending: boolean;
    /**
     * The columns of the grid and the stacks, as `grid-template-columns` takes them. Left out, the
     * size decides how many stand side by side in the window.
     */
    columns?: string;
    /** The card-wide tags the account keeps, for the markers on a stack */
    tags?: Array<DeckTagResponse>;
    /** The stack keyboard navigation points at */
    selected?: string | null;
    /** Records pointer or focus arriving on a stack */
    onActivate?: (entry: ListedEntryResponse) => void;
    /**
     * Asks for a different order.
     *
     * Only the table uses it — the other views leave ordering to the control
     * above them, because there is nothing in a grid tile to click on.
     */
    onSort: (sort: EntrySort, descending: boolean) => void;
};

/**
 * What one copy of a stack is worth, in euro
 *
 * A foil stack is worth its foil price; falling back to the ordinary one keeps
 * a foil Scryfall has not priced from reading as worthless.
 *
 * @param entry the stack
 *
 * @returns the price in euro, or `null` when the card is unpriced
 */
export function unitPrice(entry: ListedEntryResponse): number | null {
    const card = entry.card;
    if (card == null) return null;
    const cents = unitPriceCents(entry.finish, card.price_eur_cents, card.price_eur_foil_cents);
    return cents == null ? null : cents / 100;
}
