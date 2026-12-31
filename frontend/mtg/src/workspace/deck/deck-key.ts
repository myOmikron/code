/** Where what is known about decks is kept */

import type { QueryKey } from "@tanstack/react-query";
import type { SubjectRef } from "src/workspace/subjects";
import { WORKSPACE_KEY } from "src/workspace/workspace-key";

/** What is known about one deck starts with this, its key and the {@link DeckPart} follow */
export const DECK_KEY = [WORKSPACE_KEY, "deck"];

/** What the Tabs of a deck read, each part by itself; `content` is the deck, its cards and its tags */
export type DeckPart = "content" | "deviation" | "values" | "sourcing" | "collaborators" | "history" | "point";

/**
 * What tells one deck from another, whichever door it was opened through as a member
 *
 * @param ref the deck
 *
 * @returns the key
 */
export function deckKey(ref: SubjectRef): string {
    const door = ref.area === "own" || ref.area === "collaborating" ? "member" : ref.area;
    return `${door}:${ref.id}`;
}

/**
 * Where the queries about one deck are kept. What starts with it is read again after every change.
 *
 * @param key the deck, see {@link deckKey}
 * @param part what is known about the deck, left out for all of it
 * @param rest which one of several it is
 *
 * @returns the query key
 */
export function deckQueryKey(key: string, part?: DeckPart, ...rest: Array<string>): Array<string> {
    return [...DECK_KEY, key, ...(part === undefined ? [] : [part]), ...rest];
}

/**
 * What a query about a deck reads, the other way round of {@link deckQueryKey}
 *
 * @param queryKey the query key
 *
 * @returns the deck's key and the part of it
 */
export function readDeckQueryKey(queryKey: QueryKey): { deck: string; part: DeckPart | undefined } {
    const [deck, part] = queryKey.slice(DECK_KEY.length) as [string, DeckPart | undefined];
    return { deck, part };
}
