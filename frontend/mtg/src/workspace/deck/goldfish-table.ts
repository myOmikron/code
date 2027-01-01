/**
 * The test game of a goldfish Tab: it runs on while its Tab moves or hides. Knows nothing of React.
 */

import { inZone } from "src/utils/goldfish";
import type { FaceUpTop, GoldfishGame, TopLook } from "src/utils/goldfish";

/** How many moves can be taken back */
const UNDO_LIMIT = 100;

/** Where the game is kept between visits */
export type GameShelf = {
    /** The game that was running, `null` for none, `undefined` where nothing is kept any more */
    load: () => GoldfishGame | null | undefined;
    /** Keeps the game, `null` for its end */
    save: (game: GoldfishGame | null) => void;
};

/** What a move takes back */
type Snapshot = {
    /** The game */
    game: GoldfishGame | null;
    /** The top cards of the library lying face up, `null` for none */
    looking: FaceUpTop | null;
};

/** What lies on the table */
export type TableState = Snapshot & {
    /** Whether there is a move to take back */
    undoable: boolean;
};

/** A test game and every way to change it */
export class GoldfishTable {
    private state: TableState;
    private past: Array<Snapshot> = [];
    private kept: string;
    private readonly listeners = new Set<() => void>();

    /**
     * @param shelf where the game is kept
     */
    constructor(private readonly shelf: GameShelf) {
        const game = shelf.load() ?? null;
        this.kept = JSON.stringify(game);
        this.state = { game, looking: null, undoable: false };
    }

    /** @returns what lies on the table, the same object while nothing changes */
    getState = (): TableState => this.state;

    /**
     * Follows the table
     *
     * @param listener called after every change
     *
     * @returns stops following
     */
    subscribe = (listener: () => void): (() => void) => {
        this.listeners.add(listener);
        return () => this.listeners.delete(listener);
    };

    /**
     * Makes a move in the running game
     *
     * @param step the move, which returns the same game when there is nothing to do
     * @param looking the top cards lying face up afterwards, left out for the same as before
     */
    apply = (step: (game: GoldfishGame) => GoldfishGame, looking: FaceUpTop | null = this.state.looking) => {
        const { game } = this.state;
        if (game === null) return;
        const next = step(game);
        if (next === game) return;
        this.past = [...this.past.slice(-(UNDO_LIMIT - 1)), { game, looking: this.state.looking }];
        this.put({ game: next, looking });
    };

    /** Takes the last move back */
    undo = () => {
        const before = this.past.pop();
        if (before !== undefined) this.put(before);
    };

    /**
     * Turns the top cards of the library face up
     *
     * @param count how many, `null` puts them back
     * @param reason what for
     */
    look = (count: number | null, reason: TopLook = "look") => {
        const { game } = this.state;
        if (game === null || (count === null && this.state.looking === null)) return;
        const available = inZone(game, "library").length;
        this.put({ game, looking: count === null ? null : { count: Math.min(count, available), reason } });
    };

    /**
     * Starts over, with no way back into the game before
     *
     * @param game the game, `null` clears the table
     */
    reset = (game: GoldfishGame | null) => {
        this.past = [];
        this.put({ game, looking: null });
    };

    /**
     * Takes over a game that was played on elsewhere, e.g. in another window. A game that is not kept
     * any more, since only the other window is done with it, stays here and is kept again.
     */
    refresh = () => {
        const game = this.shelf.load();
        if (game === undefined) {
            if (this.state.game !== null) this.shelf.save(this.state.game);
            return;
        }
        const text = JSON.stringify(game);
        if (text === this.kept) return;
        this.past = [];
        this.kept = text;
        this.show({ game, looking: null });
    };

    /**
     * Puts something on the table and keeps the game
     *
     * @param next what lies there now
     */
    private put(next: Snapshot) {
        if (next.game !== this.state.game) {
            this.shelf.save(next.game);
            this.kept = JSON.stringify(this.shelf.load() ?? null);
        }
        this.show(next);
    }

    /**
     * Shows something on the table to everyone
     *
     * @param next what lies there now
     */
    private show(next: Snapshot) {
        this.state = { ...next, undoable: this.past.length > 0 };
        for (const listener of [...this.listeners]) listener();
    }
}
