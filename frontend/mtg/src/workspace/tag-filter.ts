/** The tags the cards of a deck or collection are narrowed to, in all its cards Tabs at once */

import { UNTAGGED } from "src/utils/deck-stats";
import type { SubjectRef } from "src/workspace/subjects";

/**
 * The chosen tags by uuid, {@link UNTAGGED} for the cards without one; a card shows with at least
 * one of them, and every card shows while none is chosen
 */
export type TagFilter = Array<string>;

/** The filters of the decks and collections that have one */
export type TagFilters = Record<string, TagFilter>;

/** The filter of whatever has none, one object so that nothing renders for it */
const NOTHING_CHOSEN: TagFilter = [];

/**
 * Names a deck or collection whichever way the reader comes to it
 *
 * @param ref the deck or collection
 *
 * @returns the key of its filter
 */
function filterKey(ref: SubjectRef): string {
    return `${ref.kind}:${ref.id}`;
}

/**
 * The filter of a deck or collection
 *
 * @param filters all filters
 * @param ref the deck or collection
 *
 * @returns its filter, the same object until it changes
 */
export function tagFilterOf(filters: TagFilters, ref: SubjectRef): TagFilter {
    return filters[filterKey(ref)] ?? NOTHING_CHOSEN;
}

/**
 * Chooses a tag for a deck or collection, or gives it up again
 *
 * @param filters all filters
 * @param ref the deck or collection
 * @param tag the tag, or {@link UNTAGGED}
 *
 * @returns the filters then
 */
export function withTagToggled(filters: TagFilters, ref: SubjectRef, tag: string): TagFilters {
    const chosen = tagFilterOf(filters, ref);
    const next = chosen.includes(tag) ? chosen.filter((other) => other !== tag) : [...chosen, tag];
    return { ...filters, [filterKey(ref)]: next };
}

/**
 * Takes the filters off decks and collections
 *
 * @param filters all filters
 * @param refs the decks and collections
 *
 * @returns the other filters, the same object where none of them had one
 */
export function withoutTagFilters(filters: TagFilters, refs: Array<SubjectRef>): TagFilters {
    const keys = refs.map(filterKey);
    if (!keys.some((key) => key in filters)) return filters;
    return Object.fromEntries(Object.entries(filters).filter(([key]) => !keys.includes(key)));
}

/**
 * Whether a tag filter lets a card through
 *
 * @param tags the tags on the card
 * @param filter the chosen tags
 *
 * @returns whether it carries one of them, or none where {@link UNTAGGED} is chosen
 */
export function hasChosenTag(tags: Array<string>, filter: TagFilter): boolean {
    if (filter.length === 0) return true;
    return tags.length === 0 ? filter.includes(UNTAGGED) : tags.some((tag) => filter.includes(tag));
}

/**
 * What is left of a filter among the tags on offer, so that a deleted tag does not hide cards
 *
 * @param filter the chosen tags
 * @param tags the tags on offer
 *
 * @returns the chosen ones in the order they are listed, {@link UNTAGGED} last
 */
export function offeredTagFilter(filter: TagFilter, tags: Array<{ uuid: string }>): TagFilter {
    return [...tags.map((tag) => tag.uuid), UNTAGGED].filter((tag) => filter.includes(tag));
}

/**
 * A tag filter in the words of the listing of a collection's cards
 *
 * @param filter the chosen tags
 *
 * @returns what is asked for, nothing where no tag is chosen
 */
export function askedTags(filter: TagFilter): { tags?: string; untagged?: boolean } {
    const tags = filter.filter((tag) => tag !== UNTAGGED);
    return {
        ...(tags.length > 0 && { tags: tags.join(",") }),
        ...(tags.length < filter.length && { untagged: true }),
    };
}

/**
 * Counts the copies each tag is on
 *
 * @param cards the cards
 *
 * @returns the number of copies by tag, those without one under {@link UNTAGGED}
 */
export function tagCounts(cards: Array<{ quantity: number; tags: Array<string> }>): Record<string, number> {
    const counts: Record<string, number> = {};
    for (const { quantity, tags } of cards) {
        for (const tag of tags.length === 0 ? [UNTAGGED] : tags) counts[tag] = (counts[tag] ?? 0) + quantity;
    }
    return counts;
}
