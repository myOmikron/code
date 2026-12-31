import { useState } from "react";

/** The sizes cards can be drawn at, smallest first */
export const GOLDFISH_SIZES = ["s", "m", "l"] as const;

/** One of the card sizes */
export type GoldfishSize = (typeof GOLDFISH_SIZES)[number];

/** How wide cards are drawn */
export type GoldfishWidths = {
    /** On the battlefield */
    table: string;
    /** In hand and in the command zone */
    hand: string;
    /** On the piles */
    pile: string;
};

/** Where the chosen size is kept, shared with the Classic layout */
const SIZE_KEY = "mtg.goldfish.size";

const WIDTHS: Record<GoldfishSize, GoldfishWidths> = {
    s: { table: "w-20 @4xl:w-24", hand: "w-16 @4xl:w-20", pile: "w-20 @4xl:w-24" },
    m: { table: "w-24 @4xl:w-28 @6xl:w-32", hand: "w-20 @4xl:w-24 @6xl:w-28", pile: "w-20 @4xl:w-24" },
    l: { table: "w-28 @4xl:w-36 @6xl:w-40", hand: "w-24 @4xl:w-32", pile: "w-20 @4xl:w-24" },
};

const COMPACT_WIDTHS: Record<GoldfishSize, GoldfishWidths> = {
    s: { table: "w-14", hand: "w-12", pile: "w-11" },
    m: { table: "w-16", hand: "w-14", pile: "w-12" },
    l: { table: "w-20", hand: "w-18", pile: "w-14" },
};

/** @returns the size cards were last drawn at, medium when none was chosen */
function loadSize(): GoldfishSize {
    try {
        const stored = window.localStorage.getItem(SIZE_KEY);
        return GOLDFISH_SIZES.find((size) => size === stored) ?? "m";
    } catch {
        return "m";
    }
}

/**
 * The size cards are drawn at, remembered for the next game
 *
 * @param compact whether the Tab has little room
 *
 * @returns the size, its setter, and how wide that makes cards in this Tab
 */
export function useGoldfishSize(compact: boolean): [GoldfishSize, (size: GoldfishSize) => void, GoldfishWidths] {
    const [size, setSize] = useState(loadSize);
    const choose = (next: GoldfishSize) => {
        setSize(next);
        try {
            window.localStorage.setItem(SIZE_KEY, next);
        } catch {
            return;
        }
    };
    return [size, choose, (compact ? COMPACT_WIDTHS : WIDTHS)[size]];
}
