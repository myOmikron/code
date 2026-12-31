/**
 * The games of the goldfish Tabs of one Workspace: each Tab has its own, which goes when the Tab
 * does. Knows nothing of React.
 */

import { parseGame, storableGame } from "src/utils/goldfish";
import { parseTabGameKey, storedKeys, tabGameKey } from "src/utils/goldfish-tab-games";
import type { TabGame } from "src/utils/goldfish-tab-games";
import { storedSurface } from "src/utils/surface";
import { GoldfishTable } from "src/workspace/deck/goldfish-table";
import type { GameShelf } from "src/workspace/deck/goldfish-table";
import type { WorkspaceState, WorkspaceStore } from "src/workspace/workspace-store";

/** The building block the games are played in */
const BLOCK = "deck-goldfish";

/** The tables of every goldfish Tab */
export class GoldfishGames {
    private readonly tables = new Map<string, GoldfishTable>();
    private seen: Pick<WorkspaceState, "arrangement" | "actives"> | null = null;

    /**
     * @param store the Workspace
     * @param scope tells its arrangement apart from the others on this device
     */
    constructor(
        private readonly store: WorkspaceStore,
        private readonly scope: string,
    ) {}

    /**
     * The table of a Tab, with the game that was running there
     *
     * @param tab the Tab
     * @param deck the deck it shows
     *
     * @returns the table, the same one each time while the Tab is open
     */
    table(tab: string, deck: string): GoldfishTable {
        const key = tabGameKey(this.scope, { tab, deck });
        const known = this.tables.get(key);
        if (known !== undefined) return known;
        const table: GoldfishTable = new GoldfishTable(this.shelf(key, () => this.tables.get(key) === table));
        this.tables.set(key, table);
        return table;
    }

    /**
     * Ties the games to the Tabs from now on, and clears those whose Tab is gone
     *
     * @returns the way to stop
     */
    connect(): () => void {
        const { tabs } = this.store.getState().arrangement;
        this.drop(({ tab }) => !(tab in tabs));
        for (const { tab, deck } of this.stored()) this.table(tab, deck);
        this.seen = null;
        this.settle();
        const stops = [
            this.store.subscribe(() => this.settle()),
            this.store.subscribeGone((refs) => {
                this.drop(({ deck }) => refs.some((ref) => ref.kind === "deck" && ref.id === deck));
                this.release();
            }),
        ];
        const { target, listener } = { target: window, listener: (event: StorageEvent) => this.follow(event.key) };
        target.addEventListener("storage", listener);
        return () => {
            for (const stop of stops) stop();
            target.removeEventListener("storage", listener);
        };
    }

    /**
     * Where a game is kept. Nothing is, once the Classic layout was chosen, be it in another window.
     *
     * @param key the storage key
     * @param used whether its table is still the one of the Tab
     *
     * @returns the shelf
     */
    private shelf(key: string, used: () => boolean): GameShelf {
        return {
            load: () => {
                try {
                    const text = window.localStorage.getItem(key);
                    return text === null ? undefined : parseGame(text);
                } catch {
                    return undefined;
                }
            },
            save: (game) => {
                if (!used() || storedSurface() === "classic") return;
                try {
                    window.localStorage.setItem(key, storableGame(game));
                } catch {
                    return;
                }
            },
        };
    }

    /** Clears the games of Tabs that went away, and lets go of Tabs whose game did */
    private settle() {
        const { arrangement, actives } = this.store.getState();
        const before = this.seen;
        if (before?.arrangement.tabs === arrangement.tabs && before.actives === actives) return;
        this.seen = { arrangement, actives };
        const left = Object.keys(before?.arrangement.tabs ?? {}).filter((tab) => !(tab in arrangement.tabs));
        if (left.length > 0) this.drop(({ tab }) => left.includes(tab));
        this.release();
    }

    /** Notes that nothing runs in the goldfish Tabs without a game, such as a duplicate */
    private release() {
        for (const { id, block } of Object.values(this.store.getState().arrangement.tabs)) {
            if (block !== BLOCK || !this.store.isRunning(id)) continue;
            const deck = this.store.subjectOf(id)?.id;
            if (deck === undefined || this.table(id, deck).getState().game === null) this.store.release(id);
        }
    }

    /**
     * Takes over what another window did to a game
     *
     * @param key the storage key it changed, `null` for all of them
     */
    private follow(key: string | null) {
        if (key === null) {
            for (const table of this.tables.values()) table.refresh();
            return;
        }
        const game = parseTabGameKey(this.scope, key);
        if (game !== null && game.tab in this.store.getState().arrangement.tabs) {
            this.table(game.tab, game.deck).refresh();
        }
    }

    /** @returns the stored games of this arrangement */
    private stored(): Array<TabGame> {
        return storedKeys()
            .map((key) => parseTabGameKey(this.scope, key))
            .filter((game) => game !== null);
    }

    /**
     * Deletes games
     *
     * @param doomed picks them
     */
    private drop(doomed: (game: TabGame) => boolean) {
        for (const key of this.tables.keys()) if (doomed(parseTabGameKey(this.scope, key)!)) this.tables.delete(key);
        for (const game of this.stored()) {
            if (doomed(game)) window.localStorage.removeItem(tabGameKey(this.scope, game));
        }
    }
}
