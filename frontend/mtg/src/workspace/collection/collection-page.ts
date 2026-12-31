/** Changes to a page of a collection, before the server has answered them */

import type { ListCardsResponse, ListedEntryResponse } from "src/api/generated";
import type { EntryEdit } from "src/utils/use-entry-mutations";
import { hasChosenTag } from "src/workspace/tag-filter";
import type { TagFilter } from "src/workspace/tag-filter";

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

/**
 * Puts a tag on every stack of a card or takes it off, and takes the stacks off a page that is
 * narrowed to other tags
 *
 * @param page the page
 * @param name the card's name
 * @param tag the tag
 * @param on whether the card carries it afterwards
 * @param filter the tags the page is narrowed to
 *
 * @returns the page
 */
export function tagCard(
    page: ListCardsResponse,
    name: string,
    tag: string,
    on: boolean,
    filter: TagFilter,
): ListCardsResponse {
    const entries = page.entries.map((entry) => {
        if (entry.card?.name !== name || entry.tags.includes(tag) === on) return entry;
        return { ...entry, tags: on ? [...entry.tags, tag] : entry.tags.filter((one) => one !== tag) };
    });
    return entries
        .filter((entry) => entry.card?.name === name && !hasChosenTag(entry.tags, filter))
        .reduce((rest, entry) => dropEntry(rest, entry.uuid), { ...page, entries });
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
