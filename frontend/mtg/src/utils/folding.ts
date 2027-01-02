/**
 * Which folders, and which sections of the Explorer, are folded shut.
 *
 * In localStorage rather than on the account: how much of the tree somebody
 * wants to see at once is about the screen they are looking at it on, not about
 * their decks. The account id is part of the key for the same reason as in
 * {@link "src/utils/deck-view-settings"}: two people sharing a browser must
 * not fold each other's folders.
 */

import { useCallback, useEffect, useState } from "react";

/** Still named after the Deck folders it held at first, so that what is folded on a device stays so */
const STORAGE_PREFIX = "cardlens.deck-folders.v1";

/**
 * The isolated storage slot for one account or for signed-out visitors
 *
 * @param accountUuid the current account, or `null` for a visitor
 *
 * @returns that user's versioned storage key
 */
function storageKey(accountUuid: string | null): string {
    return `${STORAGE_PREFIX}.${accountUuid ?? "guest"}`;
}

/**
 * Reads which folders one user has folded shut.
 *
 * @param accountUuid the current account, or `null` for a visitor
 *
 * @returns the folder ids, none when nothing is stored
 */
function loadCollapsed(accountUuid: string | null): Array<string> {
    try {
        const raw = localStorage.getItem(storageKey(accountUuid));
        if (raw === null) return [];
        const stored: unknown = JSON.parse(raw);
        if (!Array.isArray(stored)) return [];
        return stored.filter((key): key is string => typeof key === "string");
    } catch {
        return [];
    }
}

/**
 * Writes which folders are folded shut, tolerating unavailable browser storage
 *
 * @param accountUuid the current account, or `null` for a visitor
 * @param collapsed the folder ids
 */
function saveCollapsed(accountUuid: string | null, collapsed: Array<string>): void {
    try {
        localStorage.setItem(storageKey(accountUuid), JSON.stringify(collapsed));
    } catch {
        return;
    }
}

/** What {@link useFolding} hands back */
export type Folding = {
    /** Whether a folder is folded shut */
    collapsed: (key: string) => boolean;
    /** Folds a folder shut, or opens it again */
    toggle: (key: string) => void;
    /** Opens every one of these folders */
    reveal: (keys: Array<string>) => void;
};

/**
 * Keeps the folded folders in React state and localStorage.
 *
 * @param accountUuid the current account, or `null` for a visitor
 *
 * @returns the reader and the ways to change it
 */
export function useFolding(accountUuid: string | null): Folding {
    const [folded, setFolded] = useState(() => loadCollapsed(accountUuid));

    useEffect(() => setFolded(loadCollapsed(accountUuid)), [accountUuid]);

    const collapsed = useCallback((key: string) => folded.includes(key), [folded]);

    const toggle = useCallback(
        (key: string) => {
            setFolded((current) => {
                const next = current.includes(key) ? current.filter((folded) => folded !== key) : [...current, key];
                saveCollapsed(accountUuid, next);
                return next;
            });
        },
        [accountUuid],
    );

    const reveal = useCallback(
        (keys: Array<string>) => {
            setFolded((current) => {
                if (!current.some((key) => keys.includes(key))) return current;
                const next = current.filter((key) => !keys.includes(key));
                saveCollapsed(accountUuid, next);
                return next;
            });
        },
        [accountUuid],
    );

    return { collapsed, toggle, reveal };
}
