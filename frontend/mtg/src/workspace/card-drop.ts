/**
 * What becomes of a card that is dropped somewhere, or sent there from its menu. Knows nothing of
 * React and nothing of how a card is dragged.
 */

import type { DeckCardResponse, DeckZone, ListedEntryResponse } from "src/api/generated";
import type { Printing } from "src/utils/scryfall";
import type { CollectionStore } from "src/workspace/collection/collection-store";
import { filedCopy } from "src/workspace/collection/filed-copy";
import { cardFromCollection } from "src/workspace/deck/catalog-card";
import { deckKey } from "src/workspace/deck/deck-key";
import type { AddOutcome, DeckState, DeckStore } from "src/workspace/deck/deck-store";
import type { SubjectRef } from "src/workspace/subjects";

/** A card on its way, and where it comes from */
export type HeldCard =
    /** A hit of a card search */
    | { from: "search"; printing: Printing }
    /** A Deck entry, from the Tab it was picked up in */
    | { from: "deck"; deck: SubjectRef; entry: DeckCardResponse; tab: string }
    /** A stack of a collection; `physicalDeck` where the collection is what lies in a Physical deck */
    | { from: "collection"; collection: string; physicalDeck: boolean; entry: ListedEntryResponse; tab: string };

/**
 * What a card on its way is called
 *
 * @param card the card
 *
 * @returns the name, `undefined` where the catalog does not know it
 */
export function heldName(card: HeldCard): string | undefined {
    return card.from === "search" ? card.printing.name : card.entry.card?.name;
}

/**
 * How many copies of a card were there when it was picked up; a hit is always one
 *
 * @param card the card
 *
 * @returns the number
 */
export function heldCopies(card: HeldCard): number {
    return card.from === "search" ? 1 : card.entry.quantity;
}

/** Where a card can go */
export type DropPlace =
    /**
     * A zone of a deck, `writable` where the reader may edit it; `aimed` is `false` where nobody
     * named the zone and it only is where the deck files new cards
     */
    | { to: "deck"; deck: SubjectRef; name: string; zone: DeckZone; aimed: boolean; writable: boolean }
    /** A collection; `physicalDeck` where it is what lies in a Physical deck */
    | { to: "collection"; collection: string; name: string; physicalDeck: boolean }
    /** A tag of a deck or collection by its uuid, `writable` where the reader may assign it */
    | { to: "tag"; subject: SubjectRef; tag: string; name: string; writable: boolean };

/**
 * What a drop does: add a hit, file it, list the card there as well, move it there, or put a tag on
 * it beside those it has
 */
export type DropEffect = "add" | "file" | "copy" | "move" | "add-tag";

/** What became of a drop */
export type DropResult =
    /** A hit was added, with what the deck made of it */
    | { kind: "added"; outcome: AddOutcome }
    /** The copies are where they belong */
    | { kind: "done"; copies: number }
    /** The card has the tag */
    | { kind: "tagged" }
    /** The format has no room for the card in the zone */
    | { kind: "refused" }
    /** The server refused it, which it has already said */
    | { kind: "failed" }
    /** The deck could not be read */
    | { kind: "unreadable" }
    /** The copies lie in both collections, since they could not be taken out of the first one */
    | { kind: "doubled" };

/** The open decks and collections, see `DeckStores` and `CollectionStores` */
export type Shelves = {
    /** The decks */
    decks: { of: (ref: SubjectRef) => DeckStore };
    /** The collections */
    collections: { of: (uuid: string) => CollectionStore };
};

/**
 * What dropping a card from outside at a place would do: a hit, or a link to a card
 *
 * @param place the place
 *
 * @returns the effect, `null` where the place does not take it
 */
export function effectOfHit(place: DropPlace): DropEffect | null {
    switch (place.to) {
        case "deck":
            return place.writable ? "add" : null;
        case "collection":
            return place.physicalDeck ? null : "file";
        case "tag":
            return null;
    }
}

/**
 * Whether a card is one of a deck or collection
 *
 * @param card the card
 * @param subject the deck or collection
 *
 * @returns whether it was picked up there
 */
function isOf(card: Exclude<HeldCard, { from: "search" }>, subject: SubjectRef): boolean {
    if (card.from === "deck") return subject.kind === "deck" && deckKey(card.deck) === deckKey(subject);
    return subject.kind === "collection" && card.collection === subject.id;
}

/**
 * What dropping a card at a place would do
 *
 * @param card the card
 * @param place the place
 *
 * @returns the effect, `null` where the place does not take the card
 */
export function effectOf(card: HeldCard, place: DropPlace): DropEffect | null {
    if (card.from === "search") return effectOfHit(place);
    if (place.to === "tag") {
        const takes = place.writable && isOf(card, place.subject) && !card.entry.tags.includes(place.tag);
        return takes ? "add-tag" : null;
    }
    if (place.to === "deck") {
        if (!place.writable) return null;
        if (card.from === "collection" || deckKey(card.deck) !== deckKey(place.deck)) return "copy";
        return !place.aimed || card.entry.zone === place.zone ? null : "move";
    }
    if (place.physicalDeck || card.from === "deck" || card.physicalDeck) return null;
    return card.collection === place.collection ? null : "move";
}

/**
 * How many copies there are of a card right now
 *
 * @param shelves the open decks and collections
 * @param card the card
 *
 * @returns the number
 */
function copiesNow(shelves: Shelves, card: HeldCard): number {
    switch (card.from) {
        case "search":
            return 1;
        case "collection":
            return (shelves.collections.of(card.collection).find(card.entry.uuid) ?? card.entry).quantity;
        case "deck": {
            const state = shelves.decks.of(card.deck).getState();
            const cards = state.status === "ready" ? state.cards : [];
            return (cards.find((entry) => entry.uuid === card.entry.uuid) ?? card.entry).quantity;
        }
    }
}

/**
 * Waits until a deck is read or cannot be
 *
 * @param store the deck, which somebody has to listen to
 *
 * @returns its state
 */
function settled(store: DeckStore): Promise<DeckState> {
    return new Promise((done) => {
        let stop: () => void = () => undefined;
        const look = () => {
            const state = store.getState();
            if (state.status === "loading") return;
            done(state);
            queueMicrotask(() => stop());
        };
        stop = store.subscribe(look);
        look();
    });
}

/**
 * Works with a deck that maybe no Tab shows, and lets go of it afterwards
 *
 * @param shelves the open decks and collections
 * @param ref the deck
 * @param work what to do while somebody listens to it
 *
 * @returns what the work answers
 */
async function withDeck<T>(shelves: Shelves, ref: SubjectRef, work: (store: DeckStore) => Promise<T>): Promise<T> {
    const store = shelves.decks.of(ref);
    const stop = store.subscribe(() => undefined);
    try {
        return await work(store);
    } finally {
        stop();
    }
}

/**
 * Puts a card into a deck
 *
 * @param store the deck, which somebody has to listen to
 * @param card the card
 * @param zone the zone it goes into
 * @param copies how many copies
 *
 * @returns what became of it
 */
async function putInto(store: DeckStore, card: HeldCard, zone: DeckZone, copies: number): Promise<DropResult> {
    const state = await settled(store);
    if (state.status !== "ready") return { kind: "unreadable" };
    const { edit } = state;
    if (edit === null) return { kind: "refused" };
    if (card.from === "search") return { kind: "added", outcome: await edit.add(card.printing, { zone }) };
    const { printing } = card.entry;
    if (!(await edit.fits(printing, zone))) return { kind: "refused" };
    const known =
        card.from === "deck"
            ? { foil: card.entry.foil, card: card.entry.card }
            : {
                  foil: card.entry.finish !== "Nonfoil",
                  card: card.entry.card && cardFromCollection(card.entry.card, state.deck.format),
              };
    const written = await edit.putCopies({ printing, quantity: copies, zone, ...known });
    return written ? { kind: "done", copies } : { kind: "failed" };
}

/**
 * Moves a Deck entry to another zone of its deck
 *
 * @param store the deck, which somebody has to listen to
 * @param entry the Deck entry
 * @param zone the zone
 * @param copies how many copies
 * @param all whether that is every one of them
 *
 * @returns what became of it
 */
async function moveWithin(
    store: DeckStore,
    entry: string,
    zone: DeckZone,
    copies: number,
    all: boolean,
): Promise<DropResult> {
    const state = await settled(store);
    if (state.status !== "ready") return { kind: "unreadable" };
    const outcome = await (state.edit?.moveTo(entry, zone, all ? undefined : copies) ?? "refused");
    return outcome === "moved" ? { kind: "done", copies } : { kind: outcome };
}

/**
 * Puts a tag on a card, beside those it has
 *
 * @param shelves the open decks and collections
 * @param card the card, one of the deck or collection the tag belongs to
 * @param tag the tag
 *
 * @returns what became of it
 */
async function addTag(shelves: Shelves, card: HeldCard, tag: string): Promise<DropResult> {
    if (card.from === "search") return { kind: "refused" };
    const written = (done: boolean): DropResult => ({ kind: done ? "tagged" : "failed" });
    if (card.from === "collection")
        return written(await shelves.collections.of(card.collection).toggleTag(card.entry.uuid, tag, true));
    return withDeck(shelves, card.deck, async (store) => {
        const state = await settled(store);
        if (state.status !== "ready") return { kind: "unreadable" };
        return state.edit === null
            ? { kind: "refused" }
            : written(await state.edit.toggleTag(card.entry.uuid, tag, true));
    });
}

/**
 * Drops a card at a place: exactly what {@link effectOf} says, nothing where that is nothing
 *
 * @param shelves the open decks and collections; a deck that no Tab shows is read first
 * @param card the card
 * @param place the place
 * @param all whether every copy goes, one otherwise; a hit is always one
 *
 * @returns what became of it
 */
export async function dropCard(shelves: Shelves, card: HeldCard, place: DropPlace, all: boolean): Promise<DropResult> {
    const effect = effectOf(card, place);
    if (effect === null) return { kind: "refused" };
    if (place.to === "tag") return addTag(shelves, card, place.tag);
    const copies = all ? copiesNow(shelves, card) : 1;

    if (place.to === "deck")
        return withDeck(shelves, place.deck, (store) =>
            card.from === "deck" && effect === "move"
                ? moveWithin(store, card.entry.uuid, place.zone, copies, all)
                : putInto(store, card, place.zone, copies),
        );

    const target = shelves.collections.of(place.collection);
    if (card.from === "search")
        return (await target.file(filedCopy(card.printing))) ? { kind: "done", copies } : { kind: "failed" };
    if (card.from !== "collection") return { kind: "refused" };
    const outcome = await shelves.collections.of(card.collection).moveTo(target, card.entry, copies);
    if (outcome === "moved") return { kind: "done", copies };
    return { kind: outcome === "doubled" ? "doubled" : "failed" };
}
