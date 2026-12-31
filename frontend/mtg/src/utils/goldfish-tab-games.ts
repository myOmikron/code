/** Where the Workspace keeps the games of its goldfish Tabs on this device, one entry per Tab and deck */

const PREFIX = "mtg.goldfish.tab.";

/** Which game an entry holds */
export type TabGame = {
    /** The Tab it runs in */
    tab: string;
    /** The deck it is played with */
    deck: string;
};

/**
 * Where the game of a Tab is kept
 *
 * @param scope the arrangement the Tab belongs to
 * @param game which game
 * @param game.tab the Tab it runs in
 * @param game.deck the deck it is played with
 *
 * @returns the storage key
 */
export function tabGameKey(scope: string, { tab, deck }: TabGame): string {
    return `${PREFIX}${scope}.${tab}.${deck}`;
}

/**
 * Which game an entry of the storage holds
 *
 * @param scope the arrangement in question
 * @param key the storage key
 *
 * @returns the game, `null` for an entry that holds none of this arrangement
 */
export function parseTabGameKey(scope: string, key: string): TabGame | null {
    const start = `${PREFIX}${scope}.`;
    if (!key.startsWith(start)) return null;
    const [tab, deck] = key.slice(start.length).split(".");
    return deck === undefined ? null : { tab, deck };
}

/** @returns the keys of everything stored on this device, none where storage is blocked */
export function storedKeys(): Array<string> {
    try {
        const { localStorage } = window;
        return Array.from({ length: localStorage.length }, (_, index) => localStorage.key(index)).filter(
            (key) => key !== null,
        );
    } catch {
        return [];
    }
}

/** Deletes the games of all goldfish Tabs on this device, for leaving the Workspace; the Classic page keeps its own */
export function forgetTabGames(): void {
    for (const key of storedKeys()) if (key.startsWith(PREFIX)) window.localStorage.removeItem(key);
}
