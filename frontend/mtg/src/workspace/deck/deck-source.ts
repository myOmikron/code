/** Where an open deck is read from and written to, for each way a reader comes to it */

import { Api } from "src/api/api";
import type {
    AddDeckCardRequest,
    CreateDeckTagRequest,
    DeckCardResponse,
    DeckUndoResponse,
    ListDeckCardsResponse,
    MoveDeckCardRequest,
    PublicDeckResponse,
    SharedDeckResponse,
    SwapDeckCardRequest,
    UpdateDeckCardRequest,
    UpdateDeckTagRequest,
} from "src/api/generated";
import { isNotPublic } from "src/utils/public-page";
import { isDeadShareLink } from "src/utils/share-link";
import type { DeckContent, DeckHead } from "src/workspace/deck/deck-content";
import type { SubjectRef } from "src/workspace/subjects";

/** What the server does to a deck */
export type DeckWrites = {
    /** Puts copies in and answers the Deck entry they are in */
    add: (request: AddDeckCardRequest) => Promise<DeckCardResponse>;
    /** Changes a Deck entry */
    update: (entry: string, request: UpdateDeckCardRequest) => Promise<unknown>;
    /** Removes a Deck entry */
    remove: (entry: string) => Promise<unknown>;
    /** Swaps copies for another card and answers the Deck entry that is in */
    swap: (entry: string, request: SwapDeckCardRequest) => Promise<DeckCardResponse>;
    /** Moves copies to another zone and answers the Deck entry they are in */
    move: (entry: string, request: MoveDeckCardRequest) => Promise<DeckCardResponse>;
    /** Puts several cards in as one Deck change */
    fill: (requests: Array<AddDeckCardRequest>) => Promise<unknown>;
    /** Puts a tag on a card or takes it off */
    assignTag: (entry: string, tag: string, on: boolean) => Promise<unknown>;
    /** Creates a tag */
    createTag: (request: CreateDeckTagRequest) => Promise<unknown>;
    /** Changes a tag */
    updateTag: (tag: string, request: UpdateDeckTagRequest) => Promise<unknown>;
    /** Deletes a tag */
    deleteTag: (tag: string) => Promise<unknown>;
    /** Sets the bracket claim */
    setBracket: (bracket: number | null) => Promise<unknown>;
    /** Files the deck in a folder */
    setFolder: (folder: string | null) => Promise<unknown>;
    /** Undoes the latest Deck change */
    undo: () => Promise<DeckUndoResponse>;
    /** Applies the latest undone Deck change again */
    redo: () => Promise<DeckUndoResponse>;
    /** Resets the deck to a point of its Deck history */
    reset: (change: string) => Promise<unknown>;
    /** Names a point of the Deck history */
    setCheckpoint: (change: string, name: string) => Promise<unknown>;
    /** Takes the name off a point of the Deck history */
    removeCheckpoint: (change: string) => Promise<unknown>;
};

/** One deck on the server */
export type DeckSource = {
    /** Reads the deck, `null` when it is gone or not for this reader */
    read: () => Promise<DeckContent | null>;
    /** Changes the deck, `null` where nobody can through this door */
    writes: DeckWrites | null;
};

/**
 * Reads a deck a reader without a role sees
 *
 * @param deck asks for the deck
 * @param cards asks for its cards
 * @param isGone whether a failure means that it is not on show
 *
 * @returns the deck, `null` when it is not on show
 */
async function readShown(
    deck: Promise<PublicDeckResponse | SharedDeckResponse>,
    cards: Promise<ListDeckCardsResponse>,
    isGone: (error: unknown) => boolean,
): Promise<DeckContent | null> {
    try {
        const [shown, list] = await Promise.all([deck, cards]);
        const head: DeckHead = {
            name: shown.name,
            description: shown.description,
            format: shown.format,
            bracket: "bracket" in shown ? shown.bracket : null,
            allowed_color_identity: shown.allowed_color_identity,
            allow_banned: false,
            allow_duplicates: false,
            allow_extra_commanders: false,
            deck_size: null,
        };
        return { deck: head, member: null, ...list };
    } catch (error) {
        if (isGone(error)) return null;
        throw error;
    }
}

/**
 * The deck a reference leads to
 *
 * @param ref the deck
 *
 * @returns its source
 */
export function deckSource(ref: SubjectRef): DeckSource {
    const { area, id } = ref;
    if (area === "public") {
        return {
            read: () => readShown(Api.explore.decks.get(id), Api.explore.decks.cards(id), isNotPublic),
            writes: null,
        };
    }
    if (area === "shared") {
        return {
            read: () => readShown(Api.shared.decks.get(id), Api.shared.decks.cards(id), isDeadShareLink),
            writes: null,
        };
    }
    return {
        read: async () => {
            const [member, list] = await Promise.all([Api.decks.getIfThere(id), Api.decks.cards.listIfThere(id)]);
            return member === null || list === null ? null : { deck: member, member, ...list };
        },
        writes: {
            add: (request) => Api.decks.cards.add(id, request),
            update: (entry, request) => Api.decks.cards.update(id, entry, request),
            remove: (entry) => Api.decks.cards.delete(id, entry),
            swap: (entry, request) => Api.decks.cards.swap(id, entry, request),
            move: (entry, request) => Api.decks.cards.move(id, entry, request),
            fill: (cards) => Api.decks.cards.import(id, { cards, mode: "Fill" }),
            assignTag: (entry, tag, on) =>
                on ? Api.decks.cards.tag(id, entry, tag) : Api.decks.cards.untag(id, entry, tag),
            createTag: (request) => Api.decks.tags.create(id, request),
            updateTag: (tag, request) => Api.decks.tags.update(id, tag, request),
            deleteTag: (tag) => Api.decks.tags.delete(id, tag),
            setBracket: (bracket) => Api.decks.setBracket(id, bracket),
            setFolder: (folder) => Api.decks.setFolder(id, folder),
            undo: () => Api.decks.undo(id),
            redo: () => Api.decks.redo(id),
            reset: (change) => Api.decks.reset(id, change),
            setCheckpoint: (change, name) => Api.decks.setCheckpoint(id, change, name),
            removeCheckpoint: (change) => Api.decks.removeCheckpoint(id, change),
        },
    };
}
