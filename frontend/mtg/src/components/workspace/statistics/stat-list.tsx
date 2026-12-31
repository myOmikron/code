import { useRef } from "react";
import type { ReactNode } from "react";
import { useStatPlace } from "src/components/workspace/statistics/stat-sections";
import { useFittingRows } from "src/components/workspace/statistics/use-fitting-rows";

/** The gap between two rows, in pixels */
const GAP = 6;

/** The properties for {@link StatList} */
export type StatListProps = {
    /** What the list shows, for a screen reader, where no heading says it */
    label?: string;
    /** The height of a row in a flat Tab, in pixels */
    rowHeight: number;
    /** The width of a column in a flat Tab, in pixels */
    columnWidth?: number;
    /** How many rows there are */
    count: number;
    /** The rows, each a list item */
    children: ReactNode;
};

/**
 * Rows of a section: below each other, in two columns where the section is wide, and in a flat Tab
 * in as many columns as its height asks for, so that nothing has to scroll up and down there
 *
 * @returns the list
 */
export function StatList({ label, rowHeight, columnWidth = 208, count, children }: StatListProps) {
    const { shape, size } = useStatPlace();
    if (shape === "flat") {
        return (
            <FlatList label={label} rowHeight={rowHeight} columnWidth={columnWidth} count={count}>
                {children}
            </FlatList>
        );
    }
    if (shape === "large" && size === "wide") {
        return (
            <ul
                aria-label={label}
                className={"grid grid-flow-col grid-cols-2 gap-x-6"}
                style={{ rowGap: GAP, gridTemplateRows: `repeat(${Math.ceil(count / 2)}, auto)` }}
            >
                {children}
            </ul>
        );
    }
    return (
        <ul aria-label={label} className={"flex flex-col"} style={{ gap: GAP }}>
            {children}
        </ul>
    );
}

/**
 * The rows in columns of the same length, filled one after the other
 *
 * @returns the list
 */
function FlatList({
    label,
    rowHeight,
    columnWidth,
    count,
    children,
}: Required<Omit<StatListProps, "label">> & Pick<StatListProps, "label">) {
    const area = useRef<HTMLUListElement>(null);
    const fitting = useFittingRows(area, rowHeight + GAP, -GAP);
    const rows = Math.ceil(count / Math.max(1, Math.ceil(count / fitting)));
    return (
        <ul
            ref={area}
            aria-label={label}
            className={"grid min-h-0 flex-1 grid-flow-col content-start gap-x-6"}
            style={{
                rowGap: GAP,
                gridTemplateRows: `repeat(${rows}, ${rowHeight}px)`,
                gridAutoColumns: columnWidth,
            }}
        >
            {children}
        </ul>
    );
}
