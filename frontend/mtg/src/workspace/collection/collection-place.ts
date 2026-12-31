import type { Place } from "src/workspace/places";

/**
 * Where a collection of the reader opens: its cards
 *
 * @param uuid the collection
 *
 * @returns the place
 */
export function collectionPlace(uuid: string): Place {
    return {
        block: "collection-cards",
        subject: { kind: "collection", area: "own", id: uuid },
        params: {},
        tail: "",
    };
}
