/** What an open deck holds, and every change to it as a pure step, the way the server does them */

import type { DeckCardResponse, DeckResponse, DeckTagResponse, DeckZone } from "src/api/generated";
import type { CheckedDeck } from "src/utils/deck-rules";

/** What is known about a deck whoever reads it, a stranger on a public deck included */
export type DeckHead = CheckedDeck & Pick<DeckResponse, "name" | "description" | "bracket">;

/** A deck with its cards */
export type DeckContent = {
    /** Its name, format and rules */
    deck: DeckHead;
    /** Everything a member reads about it, `null` for a reader without a role */
    member: DeckResponse | null;
    /** The Deck entries */
    cards: Array<DeckCardResponse>;
    /** The tags on offer */
    tags: Array<DeckTagResponse>;
};

/** Copies that go into a deck */
export type NewCopies = Pick<DeckCardResponse, "printing" | "quantity" | "zone" | "foil" | "card"> & {
    /** The tags a Deck entry opened for them gets */
    tags?: Array<string>;
};

/** What can change about a Deck entry */
export type EntryPatch = {
    /** How many copies, none to remove the entry */
    quantity?: number;
    /** The zone it lies in */
    zone?: DeckZone;
    /** Whether the copies are foil */
    foil?: boolean;
    /** The printing, with what the catalog says about it where that is known */
    printing?: string;
    /** What the catalog says about the printing */
    card?: DeckCardResponse["card"];
};

/** What the server tells Deck entries apart by */
export type EntryKey = Pick<DeckCardResponse, "printing" | "zone" | "foil">;

/**
 * Whether two Deck entries are alike, so that the server keeps them as one
 *
 * @param left one
 * @param right the other
 *
 * @returns whether printing, zone and finish agree
 */
export function alike(left: EntryKey, right: EntryKey): boolean {
    return left.printing === right.printing && left.zone === right.zone && left.foil === right.foil;
}

/**
 * Puts copies into the deck: onto an alike Deck entry, or as one of their own
 *
 * @param content the deck
 * @param copies the copies, and the uuid a new Deck entry gets
 *
 * @returns the deck with them
 */
export function addCopies(content: DeckContent, copies: NewCopies & { uuid: string }): DeckContent {
    const found = content.cards.find((entry) => alike(entry, copies));
    if (found !== undefined) return changeEntry(content, found.uuid, { quantity: found.quantity + copies.quantity });
    return { ...content, cards: [...content.cards, { ...copies, tags: copies.tags ?? [] }] };
}

/**
 * Takes over a Deck entry as the server answered it, which leaves out the card and the tags
 *
 * @param content the deck
 * @param entry the Deck entry
 *
 * @returns the deck with it, the same again when applied twice
 */
export function putEntry(content: DeckContent, entry: DeckCardResponse): DeckContent {
    const found = content.cards.find((candidate) => candidate.uuid === entry.uuid);
    if (found === undefined) return { ...content, cards: [...content.cards, entry] };
    const next = {
        ...entry,
        card: entry.card ?? (found.printing === entry.printing ? found.card : null),
        tags: entry.tags.length > 0 ? entry.tags : found.tags,
    };
    return { ...content, cards: content.cards.map((candidate) => (candidate === found ? next : candidate)) };
}

/**
 * Changes a Deck entry. Below one copy it is removed; alike to another one it folds into that one,
 * which gets the copies and the tags.
 *
 * @param content the deck
 * @param uuid the Deck entry
 * @param patch what changes
 *
 * @returns the changed deck, the same object when the entry is gone
 */
export function changeEntry(content: DeckContent, uuid: string, patch: EntryPatch): DeckContent {
    const entry = content.cards.find((candidate) => candidate.uuid === uuid);
    if (entry === undefined) return content;
    const next = { ...entry, ...patch };
    if (next.quantity < 1) return { ...content, cards: content.cards.filter((candidate) => candidate !== entry) };

    const onto = alike(entry, next)
        ? undefined
        : content.cards.find((candidate) => candidate !== entry && alike(candidate, next));
    if (onto === undefined) {
        return { ...content, cards: content.cards.map((candidate) => (candidate === entry ? next : candidate)) };
    }
    const folded = {
        ...onto,
        quantity: onto.quantity + next.quantity,
        tags: [...new Set([...onto.tags, ...next.tags])],
    };
    return {
        ...content,
        cards: content.cards.flatMap((candidate) => {
            if (candidate === entry) return [];
            return [candidate === onto ? folded : candidate];
        }),
    };
}

/**
 * Moves some copies of a Deck entry to another zone: onto the alike one there, or as one of their
 * own. Either way they keep the tags.
 *
 * @param content the deck
 * @param entry the Deck entry
 * @param move where they go
 * @param move.zone the zone
 * @param move.quantity how many copies, fewer than the entry holds
 * @param move.uuid the uuid a new Deck entry gets
 *
 * @returns the changed deck, the same object when the entry is gone
 */
export function moveCopies(
    content: DeckContent,
    entry: string,
    { zone, quantity, uuid }: { zone: DeckZone; quantity: number; uuid: string },
): DeckContent {
    const going = content.cards.find((candidate) => candidate.uuid === entry);
    if (going === undefined) return content;
    const left = changeEntry(content, entry, { quantity: going.quantity - quantity });
    const { cards, ...rest } = addCopies(left, { ...going, zone, quantity, uuid });
    const tagged = cards.map((candidate) =>
        candidate.uuid !== entry && alike(candidate, { ...going, zone })
            ? { ...candidate, tags: [...new Set([...candidate.tags, ...going.tags])] }
            : candidate,
    );
    return { ...rest, cards: tagged };
}

/**
 * Puts a tag on a card or takes it off
 *
 * @param content the deck
 * @param uuid the Deck entry
 * @param tag the tag
 * @param on whether it sits on the card
 *
 * @returns the changed deck
 */
export function assignTag(content: DeckContent, uuid: string, tag: string, on: boolean): DeckContent {
    return {
        ...content,
        cards: content.cards.map((entry) => {
            if (entry.uuid !== uuid || entry.tags.includes(tag) === on) return entry;
            return { ...entry, tags: on ? [...entry.tags, tag] : entry.tags.filter((other) => other !== tag) };
        }),
    };
}

/**
 * Changes a tag
 *
 * @param content the deck
 * @param uuid the tag
 * @param patch what changes
 *
 * @returns the changed deck
 */
export function updateTag(
    content: DeckContent,
    uuid: string,
    patch: Partial<Pick<DeckTagResponse, "name" | "color" | "icon">>,
): DeckContent {
    return { ...content, tags: content.tags.map((tag) => (tag.uuid === uuid ? { ...tag, ...patch } : tag)) };
}

/**
 * Deletes a tag, which takes it off every card
 *
 * @param content the deck
 * @param uuid the tag
 *
 * @returns the changed deck
 */
export function dropTag(content: DeckContent, uuid: string): DeckContent {
    const without = content.cards.map((entry) =>
        entry.tags.includes(uuid) ? { ...entry, tags: entry.tags.filter((tag) => tag !== uuid) } : entry,
    );
    return { ...content, tags: content.tags.filter((tag) => tag.uuid !== uuid), cards: without };
}

/**
 * Changes what a member may set about the deck
 *
 * @param content the deck
 * @param patch the settings
 *
 * @returns the changed deck, the same object for a reader without a role
 */
export function setSettings(
    content: DeckContent,
    patch: Partial<Pick<DeckResponse, "bracket" | "folder" | "can_undo" | "can_redo">>,
): DeckContent {
    if (content.member === null) return content;
    const member = { ...content.member, ...patch };
    return { ...content, member, deck: member };
}

/**
 * Notes a Deck change: it can be undone, and what was undone before can no longer be redone
 *
 * @param content the deck
 *
 * @returns the changed deck
 */
export function recordChange(content: DeckContent): DeckContent {
    return setSettings(content, { can_undo: true, can_redo: false });
}
