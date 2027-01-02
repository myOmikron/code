/** The one search of the Explorer, which every section narrows its rows by */

/** What is searched for */
export type ExplorerSearch = {
    /** Whether anything is */
    active: boolean;
    /** Whether a row of this name stays, which every one does while nothing is searched for */
    finds: (name: string) => boolean;
};

/**
 * How many rows the search leaves in each section, by its id: `null` for one that could not be read,
 * left out while it is being read
 */
export type SectionHits = Partial<Record<string, number | null>>;

/**
 * Reads the search field
 *
 * @param query what was typed
 *
 * @returns the search
 */
export function searchFor(query: string): ExplorerSearch {
    const wanted = query.trim().toLowerCase();
    return { active: wanted !== "", finds: (name) => name.toLowerCase().includes(wanted) };
}

/**
 * Whether a search came up empty
 *
 * @param search the search
 * @param sections the ids of all sections
 * @param hits what it leaves in them
 *
 * @returns whether every section was looked through and none has a match
 */
export function nothingFound(search: ExplorerSearch, sections: Array<string>, hits: SectionHits): boolean {
    return search.active && sections.every((id) => hits[id] === 0);
}
