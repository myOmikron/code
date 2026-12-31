/** Where what is known about collections is kept */

import { WORKSPACE_KEY } from "src/workspace/workspace-key";

/** What is known about one collection starts with this, its uuid follows */
export const COLLECTION_KEY = [WORKSPACE_KEY, "collection"];

/** The lists of collections and their totals start with this */
export const COLLECTIONS_KEY = [WORKSPACE_KEY, "collections"];

/** The card-wide tags of the Account */
export const TAGS_KEY = [WORKSPACE_KEY, "tags"];

/**
 * Where the queries about one collection are kept. What starts with it is read again after every
 * change.
 *
 * @param uuid the collection
 * @param rest what is known about it
 *
 * @returns the query key
 */
export function collectionKey(uuid: string, ...rest: Array<unknown>): Array<unknown> {
    return [...COLLECTION_KEY, uuid, ...rest];
}
