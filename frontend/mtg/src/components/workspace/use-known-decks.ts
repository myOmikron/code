import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { knownDecks } from "src/workspace/known-decks";
import type { KnownDeck } from "src/workspace/known-decks";
import { ownDecksQuery, sharedDecksQuery } from "src/workspace/queries";

/** @returns every deck the reader has a role on, `null` until both lists are there */
export function useKnownDecks(): Array<KnownDeck> | null {
    const own = useQuery(ownDecksQuery).data;
    const shared = useQuery(sharedDecksQuery).data;
    return useMemo(() => (own === undefined || shared === undefined ? null : knownDecks(own, shared)), [own, shared]);
}
