/** What the home page leads with, shared by the Classic page and the Workspace's home Tab */

import { Api } from "src/api/api";
import type {
    CollectionOverviewResponse,
    CollectionTotalsResponse,
    DeckOverviewResponse,
    FormatRulesResponse,
    ListWatchListAlarmsResponse,
} from "src/api/generated";
import { deckRuleZero } from "src/utils/deck-rules";

/** How many published decks the community strip shows */
export const FRESH_DECKS = 5;

/** How many of the reader's own decks the shelf strip lists under the spotlight */
const OWN_DECKS = 4;

/** How many alarms the panel names before it stops counting them out */
export const ALARM_ROWS = 3;

/** What the reader's own numbers add up to, read in one go */
export type Personal = {
    /** Every deck they built */
    decks: Array<DeckOverviewResponse>;
    /** Every collection they keep */
    collections: Array<CollectionOverviewResponse>;
    /** Every card they own, on the shelf and in their Physical decks */
    totals: CollectionTotalsResponse;
    /** The price alarms that have gone off */
    alarms: ListWatchListAlarmsResponse;
};

/**
 * Everything the dashboard counts, in one round of requests
 *
 * @returns the reader's decks, collections and alarms
 */
export async function readPersonal(): Promise<Personal> {
    const [decks, collections, totals, alarms] = await Promise.all([
        Api.decks.list(),
        Api.collections.list(),
        Api.collections.totals(),
        // A badge is not worth the page: without an answer there is simply
        // nothing to mark.
        Api.watchLists.alarms().catch(() => ({ alarms: [], unread: 0 })),
    ]);
    return { decks, collections, totals, alarms };
}

/**
 * How far along a deck is, as a share of what it is built to
 *
 * A deck whose format sets no number, or whose format the service has dropped,
 * has no share to compute — it counts as finished so it does not crowd out a
 * deck that is genuinely still being built.
 *
 * @param overview the deck
 * @param formats the offered formats
 *
 * @returns the share between zero and one
 */
export function progress(overview: DeckOverviewResponse, formats: Array<FormatRulesResponse>): number {
    const target = targetOf(overview, formats);
    if (target === null || target === 0) return 1;
    return Math.min(1, overview.cards / target);
}

/**
 * How many cards a deck is built to, `null` when nothing says
 *
 * A table that agreed to another deck size is building toward that number, so
 * it wins over the format's — the same order the deck tile reads them in.
 *
 * @param overview the deck
 * @param formats the offered formats
 *
 * @returns the number of cards, or `null`
 */
export function targetOf(overview: DeckOverviewResponse, formats: Array<FormatRulesResponse>): number | null {
    const rules = formats.find((format) => format.slug === overview.deck.format);
    return deckRuleZero(overview.deck).deckSize ?? rules?.deck_size.cards ?? null;
}

/**
 * The deck to lead with and those listed below it.
 *
 * The lead is the deck the reader is furthest into without having finished it, which is the
 * one they came back for. Everything finished falls through to the newest, so a shelf of
 * complete decks still leads with something.
 *
 * @param decks the reader's own decks
 * @param formats the offered formats
 *
 * @returns the lead, `null` without any deck, and the newest of the others
 */
export function homeDecks(
    decks: Array<DeckOverviewResponse>,
    formats: Array<FormatRulesResponse>,
): { lead: DeckOverviewResponse | null; rest: Array<DeckOverviewResponse> } {
    const unfinished = decks
        .filter((overview) => progress(overview, formats) < 1)
        .sort((left, right) => progress(right, formats) - progress(left, formats));
    const newest = [...decks].sort((left, right) => right.deck.created_at.localeCompare(left.deck.created_at));
    const lead = unfinished[0] ?? newest[0] ?? null;
    const rest = newest.filter((overview) => overview.deck.uuid !== lead?.deck.uuid).slice(0, OWN_DECKS);
    return { lead, rest };
}
