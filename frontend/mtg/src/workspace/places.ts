/** Which Tab a URL belongs to, and which URL a Tab has: the paths are those of the Classic layout */

import { decodeSegment, parseSubject, subjectPath } from "src/workspace/subjects";
import type { SubjectArea, SubjectKind, SubjectRef } from "src/workspace/subjects";

/** How a building block belongs to decks or collections */
export type BlockSubject = {
    /** The kinds it can be about; with several it follows whichever was active last */
    kinds: Array<SubjectKind>;
    /** The areas whose decks or collections it can show */
    areas: Array<SubjectArea>;
    /** `bound`: always stays with its own; `following`: starts as a following Tab and can be bound */
    binding: "bound" | "following";
    /** What its URL carries behind the deck or collection, e.g. `cards`; without it the block has no URL */
    view?: string;
    /** Whether the bare URL of the deck or collection opens it too */
    index?: boolean;
};

/** The part of a building block that maps it to URLs */
export type BlockAddress = {
    /** The block's id */
    id: string;
    /**
     * Its path where it belongs to no deck or collection, `$name` marks a parameter. With several plain
     * ones its Tab answers to each, and has the first until it was opened by another.
     */
    path?: string | Array<string>;
    /** How it belongs to decks or collections */
    subject?: BlockSubject;
};

/** What a Tab shows: a building block and what it is about */
export type Place = {
    /** The building block's id */
    block: string;
    /** The deck or collection it is bound to, `null` for a following Tab and for blocks without one */
    subject: SubjectRef | null;
    /** The parameters of the block's own path */
    params: Record<string, string>;
    /** What the URL carries behind the block's path: a deeper path, the search, or both */
    tail: string;
    /** Which of several paths of the block it was opened by, left out for a block with just one */
    path?: string;
};

/**
 * Splits a URL into its path and its search, dropping the hash and a trailing slash
 *
 * @param href the URL below the origin
 *
 * @returns the path and the search with its question mark
 */
function split(href: string): { pathname: string; search: string } {
    const bare = href.split("#")[0];
    const mark = bare.indexOf("?");
    const pathname = mark === -1 ? bare : bare.slice(0, mark);
    const search = mark === -1 ? "" : bare.slice(mark);
    return { pathname: pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname, search };
}

/**
 * Compares a path with a block's own one
 *
 * @param pattern the block's path
 * @param pathname the path that was opened
 *
 * @returns the parameters, `null` when it is another path
 */
function matchPath(pattern: string, pathname: string): Record<string, string> | null {
    const wanted = pattern.split("/");
    const given = pathname.split("/");
    if (wanted.length !== given.length) return null;
    const params: Record<string, string> = {};
    for (const [index, segment] of wanted.entries()) {
        if (segment.startsWith("$")) {
            if (given[index] === "") return null;
            params[segment.slice(1)] = decodeSegment(given[index]);
        } else if (segment !== given[index]) {
            return null;
        }
    }
    return params;
}

/**
 * The place a URL stands for. Where the view of one block lies below that of another, as in
 * `advisor` and `advisor/combos`, the deeper one has it.
 *
 * @param blocks the building blocks there are
 * @param href the URL below the origin
 *
 * @returns the place, `null` when the area is not in the Workspace
 */
export function resolveHref(blocks: Array<BlockAddress>, href: string): Place | null {
    const { pathname, search } = split(href);
    const deepestFirst = [...blocks].sort((a, b) => (b.subject?.view?.length ?? 0) - (a.subject?.view?.length ?? 0));
    for (const block of deepestFirst) {
        if (Array.isArray(block.path)) {
            const path = block.path.find((entry) => entry === pathname);
            if (path !== undefined) return { block: block.id, subject: null, params: {}, tail: search, path };
        } else if (block.path !== undefined) {
            const params = matchPath(block.path, pathname);
            if (params !== null) return { block: block.id, subject: null, params, tail: search };
        }
        if (block.subject?.view === undefined) continue;
        const { kinds, areas, view, index } = block.subject;
        const found = parseSubject(pathname, kinds, areas);
        if (found === null) continue;
        const { ref, rest } = found;
        if (rest === "" && index === true) return { block: block.id, subject: ref, params: {}, tail: search };
        if (rest === `/${view}` || rest.startsWith(`/${view}/`)) {
            return { block: block.id, subject: ref, params: {}, tail: rest.slice(view.length + 1) + search };
        }
    }
    return null;
}

/**
 * The URL of a place
 *
 * @param block the building block
 * @param place its parameters, what follows its path, and which of several paths it was opened by
 * @param subject the deck or collection it shows right now, which for a following Tab is the active one
 *
 * @returns the URL below the origin, `null` for a place without one
 */
export function hrefOf(
    block: BlockAddress,
    place: Pick<Place, "params" | "tail" | "path">,
    subject: SubjectRef | null,
): string | null {
    if (block.subject?.view !== undefined) {
        if (subject === null || !block.subject.areas.includes(subject.area)) return null;
        const base = subjectPath(subject);
        return base === null ? null : `${base}/${block.subject.view}${place.tail}`;
    }
    if (block.path === undefined) return null;
    if (Array.isArray(block.path)) {
        const path = block.path.find((entry) => entry === place.path) ?? block.path[0];
        return path === undefined ? null : `${path}${place.tail}`;
    }
    const path = block.path.replace(/\$([^/]+)/g, (_, name: string) => encodeURIComponent(place.params[name] ?? ""));
    return `${path}${place.tail}`;
}
