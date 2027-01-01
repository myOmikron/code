import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useSyncExternalStore } from "react";
import type { CollectionResponse, ListCardsResponse, ListedEntryResponse } from "src/api/generated";
import {
    useDescribeSubject,
    useTabGone,
    useTabShown,
    useTabSubject,
    useWorkspace,
} from "src/context/workspace-context";
import { collectionHeadQuery } from "src/workspace/collection/collection-queries";
import type { CardsQuery } from "src/workspace/collection/collection-source";
import { twinOf } from "src/workspace/collection/collection-page";
import { stacksOf } from "src/workspace/collection/collection-store";
import type { CollectionStore } from "src/workspace/collection/collection-store";
import type { SubjectRef } from "src/workspace/subjects";

/** A collection that is open */
export type ReadyCollection = {
    /** How it is reached */
    ref: SubjectRef;
    /** What it is */
    collection: CollectionResponse;
    /** Its cards and the ways to change them, shared with every other Tab */
    store: CollectionStore;
};

/** A collection as a Tab has it */
export type TabCollection = {
    /** The collection, `null` while it is read or cannot be */
    open: ReadyCollection | null;
    /** Whether reading it failed */
    failed: boolean;
    /** Reads it again */
    reload: () => void;
};

/**
 * The collection the Tab around the component shows, its own or the active one for a following Tab.
 * Also names the Tab, and drops the Tabs of a collection that is gone.
 *
 * @returns the collection, `null` while a following Tab has none, or while a deck is active
 */
export function useTabCollection(): TabCollection | null {
    const { collections } = useWorkspace();
    const subject = useTabSubject();
    const ref = subject?.kind === "collection" ? subject : null;
    const shown = useTabShown();
    const gone = useTabGone();
    const { data, isError, refetch } = useQuery({
        ...collectionHeadQuery(ref?.id ?? ""),
        enabled: ref !== null && shown,
    });
    useDescribeSubject(ref, data?.name ?? null);

    const isGone = data === null;
    useEffect(() => {
        if (isGone) gone();
    }, [isGone, gone]);

    const store = ref === null ? null : collections.of(ref.id);
    const open = useMemo(
        () => (ref === null || store === null || data == null ? null : { ref, store, collection: data }),
        [ref?.id, store, data],
    );
    return ref === null ? null : { open, failed: isError && data === undefined, reload: () => void refetch() };
}

/** A page of a collection as a Tab has it */
export type CollectionPage = {
    /** The page with every change on it, `undefined` while it is read or cannot be */
    page: ListCardsResponse | undefined;
    /** Whether the page is still the one of the query before */
    outdated: boolean;
    /** Whether reading it failed */
    failed: boolean;
    /** Reads it again */
    reload: () => void;
};

/**
 * Reads a page of a collection while the Tab is on show, and follows every change to it
 *
 * @param store the collection
 * @param query which stacks the page holds
 * @param wanted whether it is needed right now; what was read before stays, and is not read again
 *
 * @returns the page
 */
export function useCollectionPage(store: CollectionStore, query: CardsQuery, wanted = true): CollectionPage {
    const shown = useTabShown();
    const gone = useTabGone();
    const { data, isError, isPlaceholderData, refetch } = useQuery({
        ...store.pageQuery(query),
        enabled: shown && wanted,
        placeholderData: keepPreviousData,
    });
    const changes = useSyncExternalStore(store.subscribe, store.getChanges);
    const key = JSON.stringify(query);
    const page = useMemo(() => (data == null ? undefined : store.shown(data, query)), [store, data, changes, key]);
    const isGone = data === null;
    useEffect(() => {
        if (isGone) gone();
    }, [isGone, gone]);
    return {
        page,
        outdated: isPlaceholderData,
        failed: isError && data === undefined,
        reload: () => void refetch(),
    };
}

/** A stack of a collection, wherever in it the stack lies */
export type OpenStack = {
    /** The stack, `null` where the collection does not have it, `undefined` while that is looked up */
    entry: ListedEntryResponse | null | undefined;
    /** Another stack of the same shape, `null` where there is none to combine with */
    twin: ListedEntryResponse | null;
};

/**
 * Finds a stack by its id, also after its printing was changed or it moved to another page
 *
 * @param store the collection
 * @param uuid the stack
 * @param printing the printing it held when it was picked
 *
 * @returns the stack
 */
export function useStack(store: CollectionStore, uuid: string, printing: string): OpenStack {
    const { page, outdated } = useCollectionPage(store, stacksOf(store.printingOf(uuid, printing)));
    const found = page?.entries.find((one) => one.uuid === uuid) ?? store.find(uuid);
    return {
        entry: found ?? (page === undefined || outdated ? undefined : null),
        twin: found === null || page === undefined ? null : (twinOf(page.entries, found) ?? null),
    };
}
