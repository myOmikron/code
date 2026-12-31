/** Where the cards of a collection are read from and written to */

import { Api } from "src/api/api";
import type {
    CardCondition,
    CardFinish,
    EntryGrouping,
    EntrySort,
    ListCardsResponse,
    NewCollectionEntry,
    UpdateCollectionEntryRequest,
} from "src/api/generated";
import { askedTags } from "src/workspace/tag-filter";
import type { TagFilter } from "src/workspace/tag-filter";

/** Which stacks of a collection a page holds, everything left out is not asked for */
export type CardsQuery = {
    /** How many stacks */
    limit?: number;
    /** How many stacks come before them */
    offset?: number;
    /** What they are ordered by */
    sort?: EntrySort;
    /** Whether that order is reversed */
    descending?: boolean;
    /** What they are grouped by */
    group?: EntryGrouping;
    /** A part of the card's name */
    search?: string;
    /** Only this printing */
    printing?: string;
    /** Only this condition */
    condition?: CardCondition;
    /** Only this finish */
    finish?: CardFinish;
    /** Only the cards of these tags */
    tags?: TagFilter;
};

/** One collection on the server */
export type CollectionSource = {
    /** Reads a page of stacks, `null` when the collection is gone */
    cards: (query: CardsQuery) => Promise<ListCardsResponse | null>;
    /** Changes a stack */
    update: (entry: string, request: UpdateCollectionEntryRequest) => Promise<unknown>;
    /** Files copies as a new stack */
    add: (entry: NewCollectionEntry) => Promise<unknown>;
    /** Removes a stack */
    remove: (entry: string) => Promise<unknown>;
    /** Puts a card-wide tag on a stack's card or takes it off */
    assignTag: (entry: string, tag: string, on: boolean) => Promise<unknown>;
};

/**
 * The reader's own collection
 *
 * @param uuid the collection
 *
 * @returns its source
 */
export function ownCollectionSource(uuid: string): CollectionSource {
    const { entries } = Api.collections;
    return {
        cards: ({ tags = [], ...query }) => Api.collections.cardsIfThere(uuid, { ...query, ...askedTags(tags) }),
        update: (entry, request) => entries.update(uuid, entry, request),
        add: (entry) => entries.add(uuid, [entry]),
        remove: (entry) => entries.delete(uuid, entry),
        assignTag: (entry, tag, on) => (on ? entries.tag(uuid, entry, tag) : entries.untag(uuid, entry, tag)),
    };
}
