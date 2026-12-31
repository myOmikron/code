/** What is known about a deck beside its content; read again after every change of the deck */

import { infiniteQueryOptions, queryOptions } from "@tanstack/react-query";
import { Api } from "src/api/api";
import { deckKey } from "src/workspace/deck/deck-key";
import { deckQueryKey } from "src/workspace/deck/deck-store";
import type { SubjectRef } from "src/workspace/subjects";

/**
 * The Deviation of a deck, for those who may edit it
 *
 * @param ref the deck
 *
 * @returns the query, `null` where the reader may not see it
 */
export function deckDeviationQuery(ref: SubjectRef) {
    return queryOptions({
        queryKey: deckQueryKey(deckKey(ref), "deviation"),
        queryFn: async () => Api.decks.deviation(ref.id),
    });
}

/**
 * List value, Physical value and Proxy replacement cost of a deck
 *
 * @param ref the deck
 *
 * @returns the query, `null` where they are not shown
 */
export function deckValuesQuery(ref: SubjectRef) {
    return queryOptions({
        queryKey: deckQueryKey(deckKey(ref), "values"),
        queryFn: async () => Api.decks.valuesIfShown(ref.id),
    });
}

/**
 * Where the cards of a deck lie and where the rest could come from, for its owner
 *
 * @param ref the deck
 *
 * @returns the query
 */
export function deckSourcingQuery(ref: SubjectRef) {
    return queryOptions({
        queryKey: deckQueryKey(deckKey(ref), "sourcing"),
        queryFn: async () => Api.decks.sourcing.read(ref.id),
    });
}

/**
 * Who works on a deck, for its owner
 *
 * @param ref the deck
 *
 * @returns the query
 */
export function deckCollaboratorsQuery(ref: SubjectRef) {
    return queryOptions({
        queryKey: deckQueryKey(deckKey(ref), "collaborators"),
        queryFn: async () => (await Api.decks.collaborators.list(ref.id)).collaborators,
    });
}

/**
 * The Deck history of a deck, newest first and page by page, for its owner
 *
 * @param ref the deck
 *
 * @returns the query
 */
export function deckHistoryQuery(ref: SubjectRef) {
    return infiniteQueryOptions({
        queryKey: deckQueryKey(deckKey(ref), "history"),
        queryFn: async ({ pageParam }) => Api.decks.history(ref.id, pageParam),
        initialPageParam: null as string | null,
        getNextPageParam: (page) => page.next_cursor ?? null,
    });
}

/**
 * A deck as it was right after one of its Deck changes, for its owner
 *
 * @param ref the deck
 * @param change the Deck change
 *
 * @returns the query
 */
export function deckPointQuery(ref: SubjectRef, change: string) {
    return queryOptions({
        queryKey: deckQueryKey(deckKey(ref), "point", change),
        queryFn: async () => Api.decks.point(ref.id, change),
        retry: false,
    });
}
