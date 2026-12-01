import clsx from "clsx";
import {
    CardSkeleton as CatalystCardSkeleton,
    Skeleton as CatalystSkeleton,
    SkeletonText as CatalystSkeletonText,
    TableBodySkeleton as CatalystTableBodySkeleton,
    TableRowSkeleton as CatalystTableRowSkeleton,
    type CardSkeletonProps,
    type SkeletonProps,
    type SkeletonTextProps,
    type SkeletonVariant,
    type TableBodySkeletonProps,
    type TableRowSkeletonProps,
} from "../base/skeleton.tsx";
import { Cut } from "../atlantis/cut.tsx";
import { Skeleton as ConsoleSkeleton, SkeletonText as ConsoleSkeletonText } from "../atlantis/skeleton.tsx";
import { themed } from "../../theme/themed.tsx";

export type {
    CardSkeletonProps,
    SkeletonProps,
    SkeletonTextProps,
    SkeletonVariant,
    TableBodySkeletonProps,
    TableRowSkeletonProps,
};

/**
 * A placeholder while content is loading: pulsing and rounded in the Catalyst look, a breathing square in the
 * Atlantis look
 *
 * @example
 * ```tsx
 * <Skeleton variant="text" width="60%" />
 * <Skeleton variant="circle" width={40} height={40} />
 * ```
 */
export const Skeleton = themed<SkeletonProps>("Skeleton", { catalyst: CatalystSkeleton, atlantis: ConsoleSkeleton });

/**
 * A paragraph of text {@link Skeleton} lines, the last one shorter
 */
export const SkeletonText = themed<SkeletonTextProps>("SkeletonText", {
    catalyst: CatalystSkeletonText,
    atlantis: ConsoleSkeletonText,
});

/**
 * The Atlantis look of {@link TableRowSkeleton}, padded like a row of the console `Table`
 *
 * @param props the Catalyst properties
 * @returns the row
 */
function AtlantisTableRowSkeleton(props: TableRowSkeletonProps) {
    return (
        <tr>
            {Array.from({ length: props.cols }, (_, i) => (
                <td
                    key={i}
                    className={clsx(
                        "border-atl-edge border-b px-3 first:pl-0 last:pr-0",
                        props.dense ? "py-2" : "py-3",
                    )}
                >
                    <ConsoleSkeleton variant={"text"} />
                </td>
            ))}
        </tr>
    );
}

/**
 * A placeholder shaped like one row of a `Table`, padded like a real row so it sits in its place without a shift
 */
export const TableRowSkeleton = themed<TableRowSkeletonProps>("TableRowSkeleton", {
    catalyst: CatalystTableRowSkeleton,
    atlantis: AtlantisTableRowSkeleton,
});

/**
 * The Atlantis look of {@link TableBodySkeleton}
 *
 * @param props the Catalyst properties
 * @returns the rows
 */
function AtlantisTableBodySkeleton(props: TableBodySkeletonProps) {
    return (
        <>
            {Array.from({ length: props.rows }, (_, i) => (
                <AtlantisTableRowSkeleton key={i} cols={props.cols} dense={props.dense} />
            ))}
        </>
    );
}

/**
 * Several {@link TableRowSkeleton}s, for inside a `TableBody`
 */
export const TableBodySkeleton = themed<TableBodySkeletonProps>("TableBodySkeleton", {
    catalyst: CatalystTableBodySkeleton,
    atlantis: AtlantisTableBodySkeleton,
});

/**
 * The Atlantis look of {@link CardSkeleton}: three lines in a small chamfered panel
 *
 * @param props the Catalyst properties
 * @returns the card
 */
function AtlantisCardSkeleton(props: CardSkeletonProps) {
    return (
        <Cut size={"sm"} line={"bg-atl-edge"} fill={"bg-atl-panel"} className={props.className} innerClassName={"p-4"}>
            <div className={"flex flex-col gap-3"}>
                <ConsoleSkeleton variant={"text"} width={"40%"} />
                <ConsoleSkeleton variant={"text"} width={"60%"} height={28} />
                <ConsoleSkeleton variant={"text"} width={"30%"} />
            </div>
        </Cut>
    );
}

/**
 * A placeholder shaped like a `Stat` card
 */
export const CardSkeleton = themed<CardSkeletonProps>("CardSkeleton", {
    catalyst: CatalystCardSkeleton,
    atlantis: AtlantisCardSkeleton,
});
