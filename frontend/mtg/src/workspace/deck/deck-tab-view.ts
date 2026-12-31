/** What one cards Tab shows of its deck: the layout and the filters, which other Tabs do not share */

import type { DeckCardResponse } from "src/api/generated";
import { DeckZone } from "src/api/generated";
import type { CardFocus } from "src/utils/card-focus";
import { DECK_GROUPINGS, DECK_SORTS } from "src/utils/deck-grouping";
import type { DeckGrouping, DeckSort } from "src/utils/deck-grouping";
import { DECK_TILE_SIZES, DECK_VIEWS } from "src/utils/deck-view-settings";
import type { DeckTileSize, DeckView } from "src/utils/deck-view-settings";
import { hasChosenTag } from "src/workspace/tag-filter";
import type { TagFilter } from "src/workspace/tag-filter";

/** What the URL of a cards Tab carries, in the words of the Classic layout; absent means not chosen */
export type DeckTabView = {
    /** What the cards are grouped by */
    group?: DeckGrouping;
    /** What the cards of a group are ordered by */
    sort?: DeckSort;
    /** The layout */
    view?: DeckView;
    /** How big the cards are drawn */
    size?: DeckTileSize;
    /** The zones that show, all where absent */
    zones?: Array<DeckZone>;
    /** The zone added cards go into */
    zone?: DeckZone;
    /** The Deck entry whose details are open */
    card?: string;
    /** Whether the link leads on to the Physical deck, as `?physical=true` does in the Classic layout */
    physical?: true;
};

/** All zones there are */
const ZONES = Object.values(DeckZone);

/**
 * Reads the part of a cards Tab's URL behind `/cards`
 *
 * @param tail the part, with its question mark
 *
 * @returns what it says, without what is not known
 */
export function parseDeckTail(tail: string): DeckTabView {
    const mark = tail.indexOf("?");
    const search = new URLSearchParams(mark === -1 ? "" : tail.slice(mark));
    const wanted = (search.get("zones") ?? "").split(",");
    const zones = ZONES.filter((zone) => wanted.includes(zone));
    const read: DeckTabView = {
        group: DECK_GROUPINGS.find((option) => option === search.get("group")),
        sort: DECK_SORTS.find((option) => option === search.get("sort")),
        view: DECK_VIEWS.find((option) => option === search.get("view")),
        size: DECK_TILE_SIZES.find((option) => option === search.get("size")),
        zones: zones.length === 0 ? undefined : zones,
        zone: ZONES.find((option) => option === search.get("zone")),
        card: search.get("card") || undefined,
        physical: search.get("physical") === "true" ? true : undefined,
    };
    return Object.fromEntries(Object.entries(read).filter(([, value]) => value !== undefined));
}

/**
 * Writes the part of a cards Tab's URL behind `/cards`
 *
 * @param view what it says
 *
 * @returns the part, empty where nothing was chosen
 */
export function deckTail(view: DeckTabView): string {
    const search = new URLSearchParams();
    for (const [key, value] of Object.entries(view)) {
        if (value !== undefined) search.set(key, String(value));
    }
    const text = search.toString();
    return text === "" ? "" : `?${text}`;
}

/**
 * Shows a zone or hides it
 *
 * @param shown the zones that show, `undefined` for all
 * @param zone the zone
 * @param all the zones the format has
 *
 * @returns the zones that show then, `undefined` for all, also when none would be left
 */
export function withZone(
    shown: Array<DeckZone> | undefined,
    zone: DeckZone,
    all: Array<DeckZone>,
): Array<DeckZone> | undefined {
    const before = shown ?? all;
    const next = all.filter((option) => before.includes(option) !== (option === zone));
    return next.length === 0 || next.length === all.length ? undefined : next;
}

/** What narrows the cards of one Tab */
export type DeckFilter = {
    /** The zones that show, all where absent */
    zones?: Array<DeckZone>;
    /** A part of the card's name */
    query: string;
    /** The cards of a remark, `null` for none */
    focus: CardFocus | null;
    /** The chosen tags, which all Tabs of the deck share; every card where absent */
    tags?: TagFilter;
};

/**
 * The cards a Tab shows
 *
 * @param cards the Deck entries
 * @param filter what narrows them
 *
 * @returns the Deck entries that are left
 */
export function shownCards(cards: Array<DeckCardResponse>, filter: DeckFilter): Array<DeckCardResponse> {
    const { zones, focus, tags = [] } = filter;
    const needle = filter.query.trim().toLocaleLowerCase();
    return cards.filter((entry) => {
        if (zones !== undefined && !zones.includes(entry.zone)) return false;
        if (!hasChosenTag(entry.tags, tags)) return false;
        const name = entry.card?.name;
        if (needle !== "" && name?.toLocaleLowerCase().includes(needle) !== true) return false;
        if (focus === null) return true;
        return focus.uuids.includes(entry.uuid) || (name !== undefined && focus.names.includes(name));
    });
}

/** How wide a card is at least, per step of the size slider, in pixels */
export const CARD_WIDTHS: Record<DeckTileSize, number> = {
    "3xs": 88,
    xxs: 108,
    xs: 132,
    s: 160,
    m: 190,
    l: 240,
    xl: 320,
};

/**
 * Whether two cards stand side by side however narrow the Tab is
 *
 * @param size the step of the size slider
 *
 * @returns whether they do, which only the biggest sizes give up
 */
export function keepsPairs(size: DeckTileSize): boolean {
    return size !== "l" && size !== "xl";
}

/**
 * The columns of a grid of cards, as many as fit into the Tab
 *
 * @param size the step of the size slider
 *
 * @returns the value for `grid-template-columns`
 */
export function cardColumns(size: DeckTileSize): string {
    const width = CARD_WIDTHS[size];
    const least = keepsPairs(size) ? `min(${width}px, calc(50% - 0.5rem))` : `min(${width}px, 100%)`;
    return `repeat(auto-fill, minmax(${least}, 1fr))`;
}

/**
 * How many stacks stand side by side
 *
 * @param width the room there is, in pixels, 0 while the Tab is hidden
 * @param size the step of the size slider
 *
 * @returns the number of columns
 */
export function stackColumns(width: number, size: DeckTileSize): number {
    return Math.max(keepsPairs(size) ? 2 : 1, Math.floor(width / CARD_WIDTHS[size]));
}
