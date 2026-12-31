/** What several Tabs can be about at once: decks and collections, and where they are read from */

/** The kinds of things that have an active one, see the glossary's Active deck */
export type SubjectKind = "deck" | "collection";

/** Through which door the reader comes to a deck or collection, which decides its URL and its API */
export type SubjectArea = "own" | "collaborating" | "public" | "shared";

/** One deck or collection */
export type SubjectRef = {
    /** Whether it is a deck or a collection */
    kind: SubjectKind;
    /** How the reader comes to it */
    area: SubjectArea;
    /** Its uuid, or the Share token in the area `shared` */
    id: string;
};

/** The start of the URLs of each area */
const PREFIXES: Record<SubjectKind, Partial<Record<SubjectArea, string>>> = {
    deck: { own: "/decks", collaborating: "/collaborating", public: "/global/decks", shared: "/shared/decks" },
    collection: { own: "/collections", public: "/global/collections", shared: "/shared/collections" },
};

/**
 * A deck or collection as one string, to compare it and to key what is known about it
 *
 * @param ref the deck or collection
 *
 * @returns the key
 */
export function subjectKey(ref: SubjectRef): string {
    return `${ref.kind}:${ref.area}:${ref.id}`;
}

/**
 * Whether two references mean the same deck or collection, read through the same door
 *
 * @param left one reference
 * @param right the other
 *
 * @returns whether they are the same
 */
export function sameSubject(left: SubjectRef | null, right: SubjectRef | null): boolean {
    if (left === null || right === null) return left === right;
    return subjectKey(left) === subjectKey(right);
}

/**
 * The URL everything about a deck or collection starts with
 *
 * @param ref the deck or collection
 *
 * @returns the path, `null` where the area has none for this kind
 */
export function subjectPath(ref: SubjectRef): string | null {
    const prefix = PREFIXES[ref.kind][ref.area];
    return prefix === undefined ? null : `${prefix}/${encodeURIComponent(ref.id)}`;
}

/**
 * Reads the deck or collection a path is about
 *
 * @param pathname the path
 * @param kinds the kinds to look for
 * @param areas the areas to look in
 *
 * @returns the reference and what follows it in the path, `null` when the path names none
 */
export function parseSubject(
    pathname: string,
    kinds: Array<SubjectKind>,
    areas: Array<SubjectArea>,
): { ref: SubjectRef; rest: string } | null {
    for (const kind of kinds) {
        for (const area of areas) {
            const prefix = PREFIXES[kind][area];
            if (prefix === undefined || !pathname.startsWith(`${prefix}/`)) continue;
            const [id, ...rest] = pathname.slice(prefix.length + 1).split("/");
            if (id === "") continue;
            return {
                ref: { kind, area, id: decodeSegment(id) },
                rest: rest.map((segment) => `/${segment}`).join(""),
            };
        }
    }
    return null;
}

/**
 * Decodes one segment of a path, leaving a malformed one as it is
 *
 * @param segment the segment
 *
 * @returns its text
 */
export function decodeSegment(segment: string): string {
    try {
        return decodeURIComponent(segment);
    } catch {
        return segment;
    }
}
