import React from "react";
import clsx from "clsx";
import {
    columnFilteringFeature,
    columnVisibilityFeature,
    createColumnHelper as createTanstackColumnHelper,
    createFilteredRowModel,
    createPaginatedRowModel,
    createSortedRowModel,
    filterFn_includesString,
    globalFilteringFeature,
    metaHelper,
    rowPaginationFeature,
    rowSortingFeature,
    sortFn_alphanumeric,
    sortFn_text,
    tableFeatures,
    useTable,
    type ColumnDef,
    type ColumnHelper,
    type PaginationState,
    type ReactTable,
    type RowData,
    type SortingState,
    type Updater,
} from "@tanstack/react-table";
import { ChevronLeftIcon, ChevronRightIcon } from "@heroicons/react/16/solid";
import { Button } from "./button.tsx";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, type TableRowProps } from "./table.tsx";

/**
 * What every {@link DataTable} column may set in its `meta`
 */
type DataTableColumnMeta = {
    /** Additional classes for every cell of the column, `max-w-56` to cut long values off */
    className?: string;
    /** Additional classes for the column's header, `text-right` beside a right aligned `className` */
    headerClassName?: string;
    /** The column names the row: below `sm` in a `stacked` table its cell leads the row without a label */
    primary?: boolean;
};

const dataTableFeatures = tableFeatures({
    columnFilteringFeature,
    columnVisibilityFeature,
    globalFilteringFeature,
    rowSortingFeature,
    rowPaginationFeature,
    filteredRowModel: createFilteredRowModel(),
    sortedRowModel: createSortedRowModel(),
    paginatedRowModel: createPaginatedRowModel(),
    filterFns: { includesString: filterFn_includesString },
    sortFns: { alphanumeric: sortFn_alphanumeric, text: sortFn_text },
    columnMeta: metaHelper<DataTableColumnMeta>(),
});

/**
 * The TanStack Table features of every {@link DataTable}: sorting, a global filter, pagination and
 * hiding columns
 */
export type DataTableFeatures = typeof dataTableFeatures;

/**
 * A column of a {@link DataTable}
 */
export type DataTableColumnDef<T extends RowData> = ColumnDef<DataTableFeatures, T, unknown>;

/**
 * A TanStack column helper for {@link DataTable} columns over rows of type `T`
 *
 * @returns the helper, bound to {@link DataTableFeatures}
 */
export function createColumnHelper<T extends RowData>(): ColumnHelper<DataTableFeatures, T> {
    return createTanstackColumnHelper<DataTableFeatures, T>();
}

/**
 * The options of {@link useDataTable}
 */
export type UseDataTableOptions<T extends RowData> = {
    /** The rows */
    data: T[];
    /** How the rows are shown, a column's `header` is the content of its {@link TableHeader} */
    columns: DataTableColumnDef<T>[];
    /**
     * The order before anyone sorts, and again once a header's sort is cleared (its third tap)
     *
     * Read once on mount.
     */
    initialSorting?: SortingState;
    /**
     * Columns to group the rows by: their sort is put in front of every other, so the rows of a
     * group stay together. Pass the same to {@link DataTableProps.groupBy} to draw the lines between them.
     *
     * Read once on mount, turned off and on with `setGrouping`.
     */
    groupBy?: string[];
    /**
     * Text that every shown row contains in one of its values, ignoring case
     *
     * The page goes back to the first when it changes.
     */
    globalFilter?: string;
    /**
     * The current page, counted from 0
     *
     * The caller owns it, typically as a `page` search parameter, so the page survives a reload and
     * going back and forth.
     */
    pageIndex: number;
    /** Called with the page the table moves to, counted from 0 */
    onPageChange: (pageIndex: number) => void;
    /** How many rows a page holds at most, `25` by default */
    pageSize?: number;
};

/**
 * Sets up the TanStack Table of a {@link DataTable}: sorted, filtered and cut into pages
 *
 * Grouping is done by sorting alone, not by TanStack's grouping model: its group rows would show
 * every item twice. The group's columns go in front of the sort, and `DataTable` draws a line
 * wherever their value changes, so every row stays a data row and the pages count items.
 *
 * A page past the last one, after the data shrank, moves to the last page.
 *
 * @param options - the rows, the columns and the page
 * @returns the `table` for {@link DataTable}, whether it is `isGrouped` and `setGrouping`, which
 *   also goes back to the first page
 */
export function useDataTable<T extends RowData>(options: UseDataTableOptions<T>) {
    const { data, columns, globalFilter, pageIndex, onPageChange, pageSize = 25 } = options;
    const [initialSorting] = React.useState(options.initialSorting ?? []);
    const [groupBy] = React.useState(options.groupBy ?? []);
    const [sorting, setSorting] = React.useState<SortingState>(initialSorting);
    const [isGrouped, setIsGrouped] = React.useState(groupBy.length > 0);

    const effectiveSorting = React.useMemo<SortingState>(() => {
        const base = sorting.length > 0 ? sorting : initialSorting;
        if (!isGrouped) return base;
        return [
            ...groupBy.filter((id) => !base.some((sort) => sort.id === id)).map((id) => ({ id, desc: false })),
            ...base,
        ];
    }, [isGrouped, sorting, initialSorting, groupBy]);

    /**
     * Hands a page change of the table to the caller
     *
     * @param updater - the new page state or how to derive it
     */
    const changePage = (updater: Updater<PaginationState>) => {
        const next = typeof updater === "function" ? updater({ pageIndex, pageSize }) : updater;
        onPageChange(next.pageIndex);
    };

    const table = useTable({
        features: dataTableFeatures,
        data,
        columns,
        state: {
            sorting: effectiveSorting,
            pagination: { pageIndex, pageSize },
            ...(globalFilter !== undefined && { globalFilter }),
        },
        onSortingChange: setSorting,
        onPaginationChange: changePage,
        globalFilterFn: "includesString",
        autoResetPageIndex: false,
    });

    const lastPageIndex = Math.max(table.getPageCount() - 1, 0);
    React.useEffect(() => {
        if (pageIndex > lastPageIndex) onPageChange(lastPageIndex);
    }, [pageIndex, lastPageIndex, onPageChange]);

    const filtered = React.useRef(globalFilter);
    React.useEffect(() => {
        if (filtered.current === globalFilter) return;
        filtered.current = globalFilter;
        onPageChange(0);
    }, [globalFilter, onPageChange]);

    const setGrouping = React.useCallback(
        (grouped: boolean) => {
            setIsGrouped(grouped);
            onPageChange(0);
        },
        [onPageChange],
    );

    return { table, isGrouped, setGrouping };
}

/**
 * The properties for {@link DataTable}
 */
export type DataTableProps<Row extends RowData> = {
    /** The table from {@link useDataTable} */
    table: ReactTable<DataTableFeatures, Row>;
    /** Draw a line between rows whose value of the first of these columns differs, `isGrouped` from {@link useDataTable} */
    groupBy?: string[];
    /** The route every row leads to, the whole row is the link */
    rowTo?: TableRowProps["to"];
    /** The route's path parameters for a row */
    rowParams?: (row: Row) => TableRowProps["params"];
    /** The route's search parameters for a row */
    rowSearch?: (row: Row) => TableRowProps["search"];
    /** The link's name for a row, read out instead of the row */
    rowTitle?: (row: Row) => string;
    /** Shown in place of the rows while there are none, after a filter that matches nothing */
    empty?: React.ReactNode;
    /** Rows tighter from `sm` on, see {@link Table} */
    dense?: boolean;
    /** Every second row on a faint teal wash, see {@link Table} */
    striped?: boolean;
    /** Below `sm` every row is a stack of its cells, each led by its column's header, see {@link Table} */
    stacked?: boolean;
    /** The page navigation's name for assistive technology, `Pages` */
    paginationLabel: string;
    /** The label of the button to the previous page, `Back` */
    previousLabel: string;
    /** The label of the button to the next page, `Next` */
    nextLabel: string;
    /** Additional classes */
    className?: string;
};

/**
 * A {@link Table} driven by TanStack Table: headers that sort, the rows of one page, the pages below
 *
 * A column that can be sorted gets a header button that shows and announces its order; the third tap
 * goes back to the initial order. The pages are numbered from `sm` on, below it the buttons frame a
 * `3 // 12` readout so the row fits a phone. With one page there is no navigation.
 *
 * @example
 * ```tsx
 * const [page, setPage] = React.useState(0);
 * const { table } = useDataTable({ data: devices, columns, pageIndex: page, onPageChange: setPage });
 *
 * <DataTable table={table} paginationLabel={"Pages"} previousLabel={"Back"} nextLabel={"Next"} />
 * ```
 */
export function DataTable<Row extends RowData>(props: DataTableProps<Row>) {
    const { table, groupBy, stacked } = props;
    const { rows } = table.getRowModel();
    const groupColumn = groupBy?.[0];
    const columnCount = table.getVisibleLeafColumns().length;
    const headers = table.getLeafHeaders();

    const pageIndex = table.state.pagination.pageIndex;
    const pageCount = table.getPageCount();

    return (
        <div className={clsx(props.className, "flex flex-col gap-4")}>
            <Table dense={props.dense} striped={props.striped} stacked={stacked}>
                <TableHead>
                    {table.getHeaderGroups().map((group) => (
                        <TableRow key={group.id}>
                            {group.headers.map((header) => {
                                const sortable = !header.isPlaceholder && header.column.getCanSort();
                                return (
                                    <TableHeader
                                        key={header.id}
                                        colSpan={header.colSpan > 1 ? header.colSpan : undefined}
                                        sortable={sortable}
                                        direction={sortable ? header.column.getIsSorted() || undefined : undefined}
                                        onSort={sortable ? header.column.getToggleSortingHandler() : undefined}
                                        className={header.column.columnDef.meta?.headerClassName}
                                    >
                                        {!header.isPlaceholder && <table.FlexRender header={header} />}
                                    </TableHeader>
                                );
                            })}
                        </TableRow>
                    ))}
                </TableHead>
                <TableBody>
                    {rows.length === 0 && props.empty !== undefined && (
                        <tr className={clsx(stacked && "max-sm:block")}>
                            <td
                                colSpan={columnCount}
                                className={clsx(
                                    "border-atl-edge text-atl-mute border-b px-0 py-6 text-center text-sm whitespace-normal",
                                    stacked && "max-sm:block",
                                )}
                            >
                                {props.empty}
                            </td>
                        </tr>
                    )}
                    {rows.map((row, index) => {
                        const boundary =
                            groupColumn !== undefined &&
                            index > 0 &&
                            row.getValue(groupColumn) !== rows[index - 1]!.getValue(groupColumn);

                        return (
                            <React.Fragment key={row.id}>
                                {boundary && (
                                    <tr aria-hidden={"true"} className={clsx(stacked && "max-sm:block")}>
                                        <td
                                            colSpan={columnCount}
                                            className={clsx(
                                                "border-atl-frame-deep h-0 border-t-2 p-0",
                                                stacked && "max-sm:block",
                                            )}
                                        />
                                    </tr>
                                )}
                                <TableRow
                                    to={props.rowTo}
                                    params={props.rowParams?.(row.original)}
                                    search={props.rowSearch?.(row.original)}
                                    title={props.rowTitle?.(row.original)}
                                >
                                    {row.getVisibleCells().map((cell) => {
                                        const meta = cell.column.columnDef.meta;
                                        const header = headers.find((leaf) => leaf.column.id === cell.column.id);
                                        return (
                                            <TableCell
                                                key={cell.id}
                                                label={
                                                    meta?.primary || header === undefined ? undefined : (
                                                        <table.FlexRender header={header} />
                                                    )
                                                }
                                                className={clsx(meta?.className, "overflow-hidden text-ellipsis")}
                                            >
                                                <table.FlexRender cell={cell} />
                                            </TableCell>
                                        );
                                    })}
                                </TableRow>
                            </React.Fragment>
                        );
                    })}
                </TableBody>
            </Table>

            {pageCount > 1 && (
                <nav aria-label={props.paginationLabel} className={"flex items-center justify-between gap-2"}>
                    <Button
                        variant={"plain"}
                        disabled={!table.getCanPreviousPage()}
                        onClick={() => table.previousPage()}
                    >
                        <ChevronLeftIcon data-slot={"icon"} />
                        {props.previousLabel}
                    </Button>
                    <span className={"text-atl-mute text-sm tracking-wider tabular-nums sm:hidden"}>
                        <span className={"text-atl-ink"}>{pageIndex + 1}</span> {"//"} {pageCount}
                    </span>
                    <ul className={"flex items-center gap-1.5 max-sm:hidden"}>
                        {pageNumbers(pageIndex + 1, pageCount).map((page, index) =>
                            page === "gap" ? (
                                <li key={`gap-${index}`} aria-hidden={"true"} className={"text-atl-mute px-1 text-sm"}>
                                    …
                                </li>
                            ) : (
                                <li key={page}>
                                    <Button
                                        variant={page === pageIndex + 1 ? "primary" : "plain"}
                                        aria-current={page === pageIndex + 1 ? "page" : undefined}
                                        onClick={() => table.setPageIndex(page - 1)}
                                        className={"min-w-9 tabular-nums"}
                                    >
                                        {page}
                                    </Button>
                                </li>
                            ),
                        )}
                    </ul>
                    <Button variant={"plain"} disabled={!table.getCanNextPage()} onClick={() => table.nextPage()}>
                        {props.nextLabel}
                        <ChevronRightIcon data-slot={"icon"} />
                    </Button>
                </nav>
            )}
        </div>
    );
}

/**
 * The page numbers to show, counted from 1: the first, the last and the current one with its
 * neighbours, `gap` where some are left out
 *
 * @param current - the current page, counted from 1
 * @param total - how many pages there are
 * @returns the page numbers and gaps in order
 */
function pageNumbers(current: number, total: number): (number | "gap")[] {
    if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);

    const pages: (number | "gap")[] = [1];
    if (current > 3) pages.push("gap");
    for (let page = Math.max(2, current - 1); page <= Math.min(total - 1, current + 1); page++) {
        pages.push(page);
    }
    if (current < total - 2) pages.push("gap");
    pages.push(total);
    return pages;
}
