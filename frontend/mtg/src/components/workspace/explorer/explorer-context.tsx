import { createContext, useCallback, useContext, useSyncExternalStore } from "react";
import type { MouseEvent } from "react";
import type { RowMark } from "src/workspace/explorer/row-mark";
import type { ExplorerSearch } from "src/workspace/explorer/search";

/** What the keys do with a row; one that is left out does nothing there */
export type RowActions = {
    /** Enter: opens it to stay, or unfolds it */
    open?: () => void;
    /** E */
    edit?: () => void;
    /** S */
    share?: () => void;
    /** Delete: asks first */
    remove?: () => void;
};

/** How the keys reach a section */
export type SectionKeys = {
    /** A: asks for a new one */
    create?: () => void;
    /** What the other keys do with a row of the section, by what it is marked as */
    actionsOf: (row: string) => RowActions;
    /** Whether a menu or dialog of the section is open, which the keys then belong to */
    busy: boolean;
};

/** What the Explorer hands its sections */
export type Explorer = {
    /** The search all sections share */
    search: ExplorerSearch;
    /** Whether a folder or section shows what lies in it, which all do during a search */
    isOpen: (key: string) => boolean;
    /** Folds a folder or section shut, or opens it; a search leaves the folding alone */
    toggle: (key: string) => void;
    /** Opens folders and sections, by key */
    reveal: (keys: Array<string>) => void;
    /** The marked row */
    mark: RowMark;
    /**
     * Tells the Explorer how many rows the search leaves in a section, `null` where it could not be
     * read; returns the way to take that back
     */
    report: (section: string, hits: number | null) => () => void;
    /** Hands the Explorer what the keys do in a section, as of the latest render */
    connect: (section: string, keys: SectionKeys) => void;
};

const ExplorerContext = createContext<Explorer | null>(null);

/** Hands the Explorer to its sections, see {@link useExplorer} */
export const ExplorerProvider = ExplorerContext.Provider;

const SectionIdContext = createContext<string | null>(null);

/** Tells every row which section it lies in, see {@link useRowMark} */
export const SectionIdProvider = SectionIdContext.Provider;

/** @returns the Explorer around the section */
export function useExplorer(): Explorer {
    const value = useContext(ExplorerContext);
    if (value === null) throw new Error("useExplorer must be used inside the Explorer");
    return value;
}

/** What a row needs so that the keys can work on it */
export type MarkableRow = {
    /** Whether it is the marked one */
    marked: boolean;
    /** What to spread onto the line of the row */
    handlers: {
        "data-row": string;
        onFocus: () => void;
        onMouseMove: (event: MouseEvent) => void;
    };
};

/**
 * Lets a row of the Explorer be marked by pointer and focus. A list that scrolls below a resting
 * pointer leaves the mark where it is.
 *
 * @param row names the row in its section
 *
 * @returns whether it is marked, and the handlers
 */
export function useRowMark(row: string): MarkableRow {
    const { mark } = useExplorer();
    const section = useContext(SectionIdContext);
    if (section === null) throw new Error("useRowMark must be used inside a section");
    const marked = useSyncExternalStore(mark.subscribe, () => mark.get()?.row === row);
    const take = useCallback(() => mark.set(section, row), [mark, section, row]);
    return {
        marked,
        handlers: {
            "data-row": row,
            onFocus: take,
            onMouseMove: ({ movementX, movementY }) => {
                if (movementX !== 0 || movementY !== 0) take();
            },
        },
    };
}
