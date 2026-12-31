/** What one cards Tab shows of its collection, which other Tabs do not share */

import { OWNER_COLLECTION_OFFER, collectionViewSearch } from "src/utils/collection-view-settings";
import type { CollectionViewSearch } from "src/utils/collection-view-settings";

/** What the URL of a cards Tab carries, in the words of the Classic layout */
export type CollectionTabView = CollectionViewSearch & {
    /** The page, counted from one */
    page: number;
    /** What the cards' names are searched for */
    q?: string;
    /** The stack whose dialog is open */
    card?: string;
};

/**
 * Reads a text of the search, which the Classic layout puts in quotes where it could be a number
 *
 * @param text the text
 *
 * @returns what it says, `undefined` for nothing
 */
function readText(text: string | null): string | undefined {
    if (text === null || text === "") return undefined;
    if (!text.startsWith('"')) return text;
    try {
        return String(JSON.parse(text)) || undefined;
    } catch {
        return text;
    }
}

/**
 * Writes a text so that the Classic layout reads it as one, also where it could be a number
 *
 * @param text the text
 *
 * @returns what stands in the search
 */
function writeText(text: string): string {
    try {
        JSON.parse(text);
        return JSON.stringify(text);
    } catch {
        return text;
    }
}

/**
 * Reads the part of a cards Tab's URL behind `/cards`
 *
 * @param tail the part, with its question mark
 *
 * @returns what it says, without what is not known
 */
export function parseCollectionTail(tail: string): CollectionTabView {
    const mark = tail.indexOf("?");
    const search = new URLSearchParams(mark === -1 ? "" : tail.slice(mark));
    const page = Number(search.get("page"));
    const read: CollectionTabView = {
        page: Number.isInteger(page) && page >= 1 ? page : 1,
        ...collectionViewSearch(Object.fromEntries(search), OWNER_COLLECTION_OFFER),
        q: readText(search.get("q")),
        card: readText(search.get("card")),
    };
    return Object.fromEntries(
        Object.entries(read).filter(([, value]) => value !== undefined),
    ) as unknown as CollectionTabView;
}

/**
 * Writes the part of a cards Tab's URL behind `/cards`
 *
 * @param view what it says
 *
 * @returns the part, empty for the first page as it is by default
 */
export function collectionTail(view: CollectionTabView): string {
    const search = new URLSearchParams();
    for (const [key, value] of Object.entries(view)) {
        if (value === undefined || (key === "page" && value === 1)) continue;
        search.set(key, typeof value === "string" ? writeText(value) : String(value));
    }
    const text = search.toString();
    return text === "" ? "" : `?${text}`;
}

/**
 * Takes the part of a cards Tab's URL behind `/cards` back to the first page
 *
 * @param tail the part, with its question mark
 *
 * @returns the part, the same one where it is there already
 */
export function firstPageTail(tail: string): string {
    const view = parseCollectionTail(tail);
    return view.page === 1 ? tail : collectionTail({ ...view, page: 1 });
}
