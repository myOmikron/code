import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useMemo } from "react";
import type { ReadyDeck } from "src/components/workspace/deck/use-open-deck";
import { useTabShown } from "src/context/workspace-context";
import { linesByEntry } from "src/utils/deck-deviation";
import type { DeckPhysical } from "src/utils/use-deck-physical";
import { deckDeviationQuery, deckSourcingQuery, deckValuesQuery } from "src/workspace/deck/deck-queries";

/**
 * The Physical deck of an open deck, as the Classic building blocks expect it
 *
 * @param open the deck
 * @param on whether the cards are to be marked with it
 * @param onChange turns that on or off, left out where nothing is marked
 *
 * @returns the Physical deck, with nothing known for a reader who may not see it
 */
export function usePhysicalDeck(open: ReadyDeck, on: boolean, onChange?: (on: boolean) => void): DeckPhysical {
    const { ref, rights } = open;
    const client = useQueryClient();
    const allowed = rights.edit;
    const inSight = useTabShown();
    const deviation = useQuery({ ...deckDeviationQuery(ref), enabled: allowed && inSight }).data ?? null;
    const values = useQuery({ ...deckValuesQuery(ref), enabled: allowed && inSight }).data ?? null;
    const sourcing = useQuery({ ...deckSourcingQuery(ref), enabled: rights.owner && inSight }).data ?? null;
    const readSourcing = useCallback(
        async () => (rights.owner ? client.fetchQuery({ ...deckSourcingQuery(ref), staleTime: 0 }) : null),
        [client, ref.id, rights.owner],
    );
    const shown = allowed && on;
    const lines = useMemo(() => (shown ? linesByEntry(deviation) : new Map()), [shown, deviation]);
    return {
        allowed,
        on: shown,
        setOn: allowed ? onChange : undefined,
        exists: deviation?.has_physical_deck === true,
        deviation,
        values,
        lines,
        sourcing,
        readSourcing,
    };
}
