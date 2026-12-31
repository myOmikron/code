import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import type { DeckTagResponse } from "src/api/generated";
import { useTabShown, useWorkspace, useWorkspaceState } from "src/context/workspace-context";
import { tagsQuery } from "src/workspace/collection/collection-queries";
import type { SubjectRef } from "src/workspace/subjects";
import { offeredTagFilter } from "src/workspace/tag-filter";
import type { TagFilter } from "src/workspace/tag-filter";

/** What stands in where the tags cannot be read, one object so that nothing renders for it */
const NO_TAGS: Array<DeckTagResponse> = [];

/** The tag filter of a deck or collection, as its Tabs share it */
export type TagFiltering = {
    /** The chosen tags in the order they are listed, the same object until they change; none shows every card */
    chosen: TagFilter;
    /** Chooses a tag, or `UNTAGGED` for the cards without one, or gives it up again */
    toggle: (tag: string) => void;
    /** Shows every card again */
    clear: () => void;
};

/**
 * The tags all cards Tabs of a deck or collection are narrowed to. The Workspace keeps them until a
 * reload; one that is deleted meanwhile no longer counts.
 *
 * @param ref the deck or collection
 * @param tags the tags it has, `undefined` while they are not known, which leaves every chosen one
 *
 * @returns the filter and the ways to change it
 */
export function useTagFilter(ref: SubjectRef, tags: Array<DeckTagResponse> | undefined): TagFiltering {
    const { store } = useWorkspace();
    const filter = useWorkspaceState(() => store.tagFilterOf(ref));
    const chosen = useMemo(() => (tags === undefined ? filter : offeredTagFilter(filter, tags)), [filter, tags]);
    return {
        chosen,
        toggle: (tag) => store.toggleTagFilter(ref, tag),
        clear: () => store.clearTagFilter(ref),
    };
}

/**
 * The Global tags all cards Tabs of a collection are narrowed to, see {@link useTagFilter}
 *
 * @param ref the collection
 *
 * @returns the filter and the ways to change it
 */
export function useCollectionTagFilter(ref: SubjectRef): TagFiltering {
    const { data, isError } = useQuery({ ...tagsQuery, enabled: useTabShown() });
    return useTagFilter(ref, data ?? (isError ? NO_TAGS : undefined));
}
