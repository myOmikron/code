/** Changes to a page of a collection, before the server has answered them */

import type { ListCardsResponse, ListedEntryResponse } from "src/api/generated";
import type { EntryEdit } from "src/utils/use-entry-mutations";
import type { CardsQuery } from "src/workspace/collection/collection-source";
import { hasChosenTag } from "src/workspace/tag-filter";

/**
 * Changes how many copies a page counts, in all and in the group of a stack
 *
 * @param page the page
 * @param entry the stack
 * @param by how many copies more
 *
 * @returns the page
 */
function count(page: ListCardsResponse, entry: ListedEntryResponse, by: number): ListCardsResponse {
    if (by === 0) return page;
    return {
        ...page,
        total_copies: page.total_copies + by,
        groups: page.groups.map((group) =>
            group.key === (entry.group ?? "") ? { ...group, copies: group.copies + by } : group,
        ),
    };
}

/**
 * Changes a stack on a page
 *
 * @param page the page
 * @param uuid the stack
 * @param edit what changes; a field left out stays
 * @param card what the listing says about the card, where another printing changes that
 *
 * @returns the page, the same one where the stack is not on it
 */
export function editEntry(
    page: ListCardsResponse,
    uuid: string,
    edit: EntryEdit,
    card?: ListedEntryResponse["card"],
): ListCardsResponse {
    const found = page.entries.find((entry) => entry.uuid === uuid);
    if (found === undefined) return page;
    const patch = Object.fromEntries(
        Object.entries({ ...edit, card }).filter(([, value]) => value !== undefined),
    ) as Partial<ListedEntryResponse>;
    const entries = page.entries.map((entry) => (entry.uuid === uuid ? { ...entry, ...patch } : entry));
    return count({ ...page, entries }, found, (edit.quantity ?? found.quantity) - found.quantity);
}

/**
 * Takes a stack off a page
 *
 * @param page the page
 * @param uuid the stack
 *
 * @returns the page, the same one where the stack is not on it
 */
export function dropEntry(page: ListCardsResponse, uuid: string): ListCardsResponse {
    const found = page.entries.find((entry) => entry.uuid === uuid);
    if (found === undefined) return page;
    const entries = page.entries.filter((entry) => entry.uuid !== uuid);
    const gone = page.entries.length - entries.length;
    const groups = page.groups.map((group) =>
        group.key === (found.group ?? "") ? { ...group, stacks: group.stacks - 1 } : group,
    );
    return count(
        { ...page, entries, groups, total: page.total - 1, listed: page.listed - gone },
        found,
        -found.quantity,
    );
}

/**
 * Leaves some of a stack's copies on a page
 *
 * @param page the page
 * @param uuid the stack
 * @param quantity how many copies stay, none takes the stack off
 *
 * @returns the page
 */
export function keepCopies(page: ListCardsResponse, uuid: string, quantity: number): ListCardsResponse {
    return quantity < 1 ? dropEntry(page, uuid) : editEntry(page, uuid, { quantity });
}

/** Which tags come onto a card and go from it */
export type TagChange = {
    /** The one that comes */
    on?: string;
    /** The one that goes */
    off?: string;
};

/**
 * Whether the place of a card on a page follows from its name and its tags alone
 *
 * @param query which stacks the page holds
 *
 * @returns whether nothing else decides it
 */
function goesByName(query: CardsQuery): boolean {
    const { limit: _limit, offset: _offset, tags = [], sort, descending = false, ...narrowing } = query;
    const plain = Object.values(narrowing).every((value) => value === undefined || value === "none");
    return tags.length > 0 && sort === "name" && !descending && plain;
}

/**
 * Puts a stack where it belongs on a page by its name
 *
 * @param page the page
 * @param stack the stack
 * @param query which stacks the page holds
 *
 * @returns the page, the same one where the stack is on it already or may belong on another one
 */
function insertByName(page: ListCardsResponse, stack: ListedEntryResponse, query: CardsQuery): ListCardsResponse {
    const { offset = 0, limit = Infinity } = query;
    const { entries } = page;
    const name = stack.card?.name;
    if (name === undefined || entries.some((entry) => entry.uuid === stack.uuid)) return page;
    const next = entries.findIndex((entry) => (entry.card?.name ?? "").localeCompare(name) > 0);
    const at = next === -1 ? entries.length : next;
    const before = at === 0 && offset > 0;
    const behind = at >= limit || (at === entries.length && offset + entries.length < page.listed);
    if (before || behind) return page;
    return {
        ...page,
        entries: [...entries.slice(0, at), stack, ...entries.slice(at)].slice(0, limit),
        total: page.total + 1,
        listed: page.listed + 1,
        total_copies: page.total_copies + stack.quantity,
    };
}

/**
 * Changes the tags on every stack of a card. On a page that is narrowed to tags, the stacks go that
 * no longer match, and the one the change was made on comes where it did not match before and its
 * place is certain.
 *
 * @param page the page
 * @param card the stack the change is made on, as it was before
 * @param change which tags come and go
 * @param query which stacks the page holds
 *
 * @returns the page
 */
export function tagCard(
    page: ListCardsResponse,
    card: ListedEntryResponse,
    change: TagChange,
    query: CardsQuery,
): ListCardsResponse {
    const name = card.card?.name;
    if (name === undefined) return page;
    const { tags: filter = [] } = query;
    const changed = (entry: ListedEntryResponse): ListedEntryResponse => {
        const kept = entry.tags.filter((tag) => tag !== change.off);
        const tags = change.on === undefined || kept.includes(change.on) ? kept : [...kept, change.on];
        return { ...entry, tags };
    };
    const entries = page.entries.map((entry) => (entry.card?.name === name ? changed(entry) : entry));
    const left = entries
        .filter((entry) => entry.card?.name === name && !hasChosenTag(entry.tags, filter))
        .reduce((rest, entry) => dropEntry(rest, entry.uuid), { ...page, entries });
    const tagged = changed(card);
    const comes = !hasChosenTag(card.tags, filter) && hasChosenTag(tagged.tags, filter);
    return comes && goesByName(query) ? insertByName(left, tagged, query) : left;
}

/** The shape of a stack: copies of the same shape lie in one stack */
export type Shape = Pick<ListedEntryResponse, "printing" | "condition" | "finish" | "signed">;

/**
 * Finds another stack of the same shape
 *
 * @param entries the stacks to look through
 * @param shape the shape, of a stack that is not its own twin
 *
 * @returns the other stack, `undefined` where there is none
 */
export function twinOf<Entry extends Shape & { uuid: string }>(
    entries: Array<Entry>,
    shape: Shape & { uuid?: string },
): Entry | undefined {
    return entries.find(
        (entry) =>
            entry.uuid !== shape.uuid &&
            entry.printing === shape.printing &&
            entry.condition === shape.condition &&
            entry.finish === shape.finish &&
            entry.signed === shape.signed,
    );
}

/**
 * The stack a copy is taken from: the one a new copy is filed into, else the last one
 *
 * @param entries the stacks of the printing
 * @param printing the printing
 * @param finish the finish a new copy is filed in
 *
 * @returns the stack, `undefined` where there is none
 */
export function stackToTakeFrom(
    entries: Array<ListedEntryResponse>,
    printing: string,
    finish: ListedEntryResponse["finish"],
): ListedEntryResponse | undefined {
    const plain = twinOf(entries, { printing, finish, condition: "NearMint", signed: false });
    return plain ?? entries.findLast((entry) => entry.printing === printing);
}
