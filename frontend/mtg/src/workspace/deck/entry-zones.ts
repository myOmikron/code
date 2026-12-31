/** The zones a Deck entry can lie in */

import type { DeckZone } from "src/api/generated";
import { canBeCommander } from "src/utils/commander";
import type { CommanderCandidate } from "src/utils/commander";

/**
 * The zones a Deck entry can lie in, the commanders only where its card can lead
 *
 * @param zones the zones the format has
 * @param current the zone the entry lies in, `undefined` without an entry
 * @param card the entry's card, `null` while it is not known
 *
 * @returns those zones, the one it lies in always among them
 */
export function entryZones(
    zones: Array<DeckZone>,
    current: DeckZone | undefined,
    card: CommanderCandidate | null,
): Array<DeckZone> {
    return zones.filter(
        (zone) => zone !== "Commander" || current === "Commander" || (card !== null && canBeCommander(card)),
    );
}
