import { useEffect, useState } from "react";
import type { ListedCard } from "src/utils/provisional-printing";
import { provisionalPrinting } from "src/utils/provisional-printing";
import { resolvePrintings } from "src/utils/scryfall";
import type { Printing } from "src/utils/scryfall";

/**
 * Looks up a printing
 *
 * @param id its Scryfall id, `null` for none
 * @param listed what a list already says about it, which shows until the full record is there
 *
 * @returns the printing, `undefined` while it is looked up, `null` where there is none
 */
export function usePrinting(id: string | null, listed?: ListedCard | null): Printing | null | undefined {
    const [answer, setAnswer] = useState<{ id: string; printing: Printing | null } | null>(null);

    useEffect(() => {
        if (id === null) return;
        let gone = false;
        resolvePrintings([id])
            .then((resolved) => resolved.get(id) ?? null)
            .catch(() => null)
            .then((printing) => {
                if (!gone) setAnswer({ id, printing });
            });
        return () => {
            gone = true;
        };
    }, [id]);

    if (id === null) return null;
    const found = answer?.id === id ? answer.printing : undefined;
    if (found != null) return found;
    return listed == null ? found : provisionalPrinting(id, listed);
}
