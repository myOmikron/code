/** The one marked row of the Explorer, which its keys work on */

/** A row that can be marked */
export type MarkedRow = {
    /** The section it lies in */
    section: string;
    /** Names it: the id of what it shows, or the key of the section for its heading */
    row: string;
};

/** Holds the marked row, outside of React so that only the rows it moves between are drawn again */
export type RowMark = {
    /** @returns the marked row, `null` before there is one */
    get: () => MarkedRow | null;
    /** Marks a row in place of the one before */
    set: (section: string, row: string) => void;
    /** Listens to the mark moving, and returns the way to stop */
    subscribe: (listener: () => void) => () => void;
};

/** @returns a mark that lies on no row yet */
export function createRowMark(): RowMark {
    const listeners = new Set<() => void>();
    let marked: MarkedRow | null = null;
    return {
        get: () => marked,
        set: (section, row) => {
            if (marked?.section === section && marked.row === row) return;
            marked = { section, row };
            for (const listener of [...listeners]) listener();
        },
        subscribe: (listener) => {
            listeners.add(listener);
            return () => void listeners.delete(listener);
        },
    };
}
