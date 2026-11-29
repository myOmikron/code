import {
    ColumnDef,
    ColumnHelper,
    columnFilteringFeature,
    columnVisibilityFeature,
    createColumnHelper as createTanstackColumnHelper,
    createFilteredRowModel,
    createPaginatedRowModel,
    createSortedRowModel,
    filterFn_includesString,
    functionalUpdate,
    globalFilteringFeature,
    metaHelper,
    PaginationState,
    ReactTable,
    RowData,
    rowPaginationFeature,
    rowSortingFeature,
    sortFn_alphanumeric,
    sortFn_text,
    SortingState,
    tableFeatures,
    Updater,
    useTable,
} from "@tanstack/react-table";
import clsx from "clsx";
import React from "react";
import { useTranslation } from "react-i18next";
import { useLatest } from "../../wizard/use-latest";
import { LinkProps } from "./link";
import {
    Pagination,
    PaginationGap,
    PaginationList,
    PaginationNext,
    PaginationPage,
    PaginationPrevious,
} from "./pagination";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableProps, TableRow } from "./table";

/** Meta every {@link DataTable} column may set */
export type DataTableColumnMeta = {
    /** Extra classes for every {@link TableCell} of this column */
    className?: string;
    /** Extra classes for the column's {@link TableHeader} */
    headerClassName?: string;
};

/** The table features every {@link DataTable} uses: sorting, global and column filtering, pagination, visibility */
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

/** The features type of a {@link DataTable} */
export type DataTableFeatures = typeof dataTableFeatures;

/** A column definition of a {@link DataTable} */
export type DataTableColumnDef<T extends RowData> = ColumnDef<DataTableFeatures, T, unknown>;

/** The TanStack table instance a {@link DataTable} renders, as returned by {@link useDataTable} */
export type DataTableInstance<T extends RowData> = ReactTable<DataTableFeatures, T>;

/**
 * Creates a column helper for {@link DataTable} columns of rows of type `T`
 *
 * @returns a TanStack column helper bound to {@link DataTableFeatures}
 */
export function createColumnHelper<T extends RowData>(): ColumnHelper<DataTableFeatures, T> {
    return createTanstackColumnHelper<DataTableFeatures, T>();
}

/**
 * The page numbers (1-based) to offer for a page, with "gap" for an ellipsis: all of them up to 7 pages, otherwise
 * the first, the last and the neighbours of the current one
 *
 * @param current the current page number, 1-based
 * @param total the number of pages
 * @returns the page numbers and gaps in display order
 */
export function dataTablePageNumbers(current: number, total: number): (number | "gap")[] {
    if (total <= 7) {
        return Array.from({ length: total }, (_, i) => i + 1);
    }
    const pages: (number | "gap")[] = [1];
    if (current > 3) pages.push("gap");
    for (let p = Math.max(2, current - 1); p <= Math.min(total - 1, current + 1); p++) {
        pages.push(p);
    }
    if (current < total - 2) pages.push("gap");
    pages.push(total);
    return pages;
}

/**
 * Whether two sortings order by the same columns in the same directions
 *
 * @param a one sorting
 * @param b the other sorting
 * @returns whether they are equal
 */
function sameSorting(a: SortingState, b: SortingState): boolean {
    return a.length === b.length && a.every((sort, i) => sort.id === b[i]!.id && sort.desc === b[i]!.desc);
}

/**
 * The parameters of {@link useDataTable}
 */
export type UseDataTableParams<T extends RowData> = {
    /** The rows to show */
    data: T[];
    /** How to show the rows, one definition per column */
    columns: DataTableColumnDef<T>[];
    /**
     * The order before any user interaction, and the order the table falls back to once the user clears a column's
     * sort. Captured on mount.
     */
    initialSorting?: SortingState;
    /**
     * Column IDs to group the rows by: rows of the same group stay together and {@link DataTable} draws a separator
     * between groups when given the same `groupBy`. The table starts grouped when set. Captured on mount.
     */
    groupBy?: string[];
    /**
     * The current page index (0-based). Pagination is controlled: the caller owns the page, typically as a `page`
     * URL search param, so it survives reloads and back/forward navigation.
     */
    pageIndex: number;
    /**
     * Called with the new page index (0-based) whenever the table changes the page: the pagination buttons,
     * {@link UseDataTableResult.setGrouping}, or a page beyond the last one after the rows shrank.
     */
    onPageChange: (pageIndex: number) => void;
    /** How many rows a page holds at most. Defaults to 25. */
    pageSize?: number;
};

/**
 * The result of {@link useDataTable}
 */
export type UseDataTableResult<T extends RowData> = {
    /** The table to pass to {@link DataTable} */
    table: DataTableInstance<T>;
    /** Whether the rows are currently grouped by `groupBy` */
    isGrouped: boolean;
    /** Turns grouping on or off and returns to the first page */
    setGrouping: (grouped: boolean) => void;
};

/**
 * Sets up a TanStack table with sorting, filtering and controlled pagination for a {@link DataTable}.
 *
 * Grouping is visual only: the `groupBy` columns are put in front of the active sort, so rows of a group are
 * consecutive, and {@link DataTable} draws a separator where the group value changes. TanStack's grouped row model
 * is deliberately not used, as it adds synthetic group rows that show up as duplicates and break per-row pagination.
 *
 * Filter through the table itself, e.g. `table.setGlobalFilter(search)` (matches any cell, case-insensitive) or
 * `table.getColumn("kind")?.setFilterValue("Server")`. The page is not reset on sort or filter changes; reset it
 * yourself (`onPageChange(0)`) where wanted. A page beyond the last one moves to the last one.
 *
 * @param params how to configure the table
 * @returns the table for {@link DataTable} and the grouping state
 */
export function useDataTable<T extends RowData>(params: UseDataTableParams<T>): UseDataTableResult<T> {
    const { data, columns, initialSorting = [], groupBy = [], pageIndex, onPageChange, pageSize = 25 } = params;
    const [sorting, setSorting] = React.useState<SortingState>(initialSorting);
    const [isGrouped, setIsGrouped] = React.useState<boolean>(groupBy.length > 0);

    const initialSortingRef = React.useRef(initialSorting);
    const groupByRef = React.useRef(groupBy);

    const effectiveSorting = React.useMemo<SortingState>(() => {
        const base = sorting.length > 0 ? sorting : initialSortingRef.current;
        if (!isGrouped) return base;
        const groups = groupByRef.current
            .filter((id) => !base.some((sort) => sort.id === id))
            .map((id) => ({ id, desc: false }));
        return [...groups, ...base];
    }, [isGrouped, sorting]);

    /**
     * Applies a sorting change. Clearing the sort falls back to the initial sorting; when that is what is shown
     * already (a column the initial sorting orders descending, which TanStack clears after descending), the
     * initial sorting is reversed instead, so the click is not lost.
     *
     * @param updater the new sorting or a function of the user's current sorting
     */
    const onSortingChange = (updater: Updater<SortingState>) => {
        setSorting((current) => {
            const next = functionalUpdate(updater, current);
            if (next.length > 0 || !sameSorting(current, initialSortingRef.current)) return next;
            return current.map((sort) => ({ ...sort, desc: !sort.desc }));
        });
    };

    /**
     * Passes a page change on to the caller
     *
     * @param updater the new pagination or a function of the current one
     */
    const onPaginationChange = (updater: Updater<PaginationState>) => {
        onPageChange(functionalUpdate(updater, { pageIndex, pageSize }).pageIndex);
    };

    const table = useTable({
        features: dataTableFeatures,
        data,
        columns,
        state: { sorting: effectiveSorting, pagination: { pageIndex, pageSize } },
        onSortingChange,
        onPaginationChange,
        globalFilterFn: "includesString",
        autoResetPageIndex: false,
    });

    const lastPageIndex = Math.max(table.getPageCount() - 1, 0);
    const latestOnPageChange = useLatest(onPageChange);
    React.useEffect(() => {
        if (pageIndex > lastPageIndex) latestOnPageChange.current(lastPageIndex);
    }, [pageIndex, lastPageIndex, latestOnPageChange]);

    /**
     * Turns grouping on or off and returns to the first page
     *
     * @param grouped whether to group
     */
    const setGrouping = (grouped: boolean) => {
        setIsGrouped(grouped);
        onPageChange(0);
    };

    return { table, isGrouped, setGrouping };
}

/**
 * The properties for {@link DataTable}
 */
export type DataTableProps<T extends RowData> = {
    /** The table to render, from {@link useDataTable} */
    table: DataTableInstance<T>;
    /**
     * Column IDs whose value change between two consecutive rows draws a separator. Pass `useDataTable`'s `groupBy`
     * while {@link UseDataTableResult.isGrouped}, leave it out for flat rendering.
     */
    groupBy?: string[];
    /** Where each row links to */
    rowHref?: LinkProps["href"];
    /** Path params of a row's link */
    rowParams?: (row: T) => LinkProps["params"];
    /** Search params of a row's link */
    rowSearch?: (row: T) => LinkProps["search"];
} & Pick<TableProps, "bleed" | "dense" | "grid" | "striped" | "stickyHeader" | "scrollable" | "className">;

/**
 * Renders a table from {@link useDataTable}: a {@link Table} with one {@link TableHeader} per column, followed by a
 * {@link Pagination} once there is more than one page.
 *
 * A column's `header` is the header's content; the header is sortable whenever the column is (accessor columns
 * are, unless they set `enableSorting: false`), cycling ascending, descending and back to the initial order.
 * A column's `meta.className` goes on each of its cells, `meta.headerClassName` on its header.
 *
 * @example
 * ```tsx
 * const columnHelper = createColumnHelper<Device>();
 * const columns = columnHelper.columns([
 *     columnHelper.accessor("name", { header: () => t("label.name"), cell: (info) => <Strong>{info.getValue()}</Strong> }),
 *     columnHelper.accessor("kind", { header: () => t("label.kind"), meta: { className: "max-w-56" } }),
 * ]);
 *
 * const { page } = Route.useSearch();
 * const navigate = Route.useNavigate();
 * const { table } = useDataTable({
 *     data: devices,
 *     columns,
 *     initialSorting: [{ id: "name", desc: false }],
 *     pageIndex: page - 1,
 *     onPageChange: (index) => navigate({ search: { page: index + 1 } }),
 * });
 *
 * return <DataTable table={table} rowHref={"/devices/$id"} rowParams={(device) => ({ id: device.id })} />;
 * ```
 */
export function DataTable<T extends RowData>(props: DataTableProps<T>) {
    const { table, groupBy, rowHref, rowParams, rowSearch, ...tableProps } = props;
    const [tg] = useTranslation();
    const { rows } = table.getRowModel();
    const groupColumn = groupBy?.[0];
    const columnCount = table.getVisibleLeafColumns().length;

    const pageIndex = table.state.pagination.pageIndex;
    const pageCount = table.getPageCount();

    return (
        <div className={"flex flex-col gap-4"}>
            <Table {...tableProps}>
                <TableHead>
                    {table.getHeaderGroups().map((headerGroup) => (
                        <TableRow key={headerGroup.id}>
                            {headerGroup.headers.map((header) => {
                                const column = header.column;
                                return (
                                    <TableHeader
                                        key={header.id}
                                        colSpan={header.colSpan > 1 ? header.colSpan : undefined}
                                        className={column.columnDef.meta?.headerClassName}
                                        sortable={!header.isPlaceholder && column.getCanSort()}
                                        direction={column.getIsSorted() || undefined}
                                        onSort={() => column.toggleSorting()}
                                    >
                                        {header.isPlaceholder ? null : <table.FlexRender header={header} />}
                                    </TableHeader>
                                );
                            })}
                        </TableRow>
                    ))}
                </TableHead>
                <TableBody>
                    {rows.map((row, i) => {
                        const groupBoundary =
                            groupColumn !== undefined &&
                            i > 0 &&
                            row.getValue(groupColumn) !== rows[i - 1]!.getValue(groupColumn);

                        return (
                            <React.Fragment key={row.id}>
                                {groupBoundary && (
                                    <tr aria-hidden={"true"} data-slot={"data-table-group-separator"}>
                                        <td
                                            colSpan={columnCount}
                                            className={"h-px border-t-2 border-t-zinc-300 p-0 dark:border-t-white/20"}
                                        />
                                    </tr>
                                )}
                                <TableRow
                                    href={rowHref}
                                    params={rowParams?.(row.original)}
                                    search={rowSearch?.(row.original)}
                                >
                                    {row.getVisibleCells().map((cell) => (
                                        <TableCell
                                            key={cell.id}
                                            className={clsx(cell.column.columnDef.meta?.className, "truncate")}
                                        >
                                            <table.FlexRender cell={cell} />
                                        </TableCell>
                                    ))}
                                </TableRow>
                            </React.Fragment>
                        );
                    })}
                </TableBody>
            </Table>

            {pageCount > 1 && (
                <Pagination aria-label={tg("accessibility.pagination", { defaultValue: "Page navigation" })}>
                    <PaginationPrevious disabled={!table.getCanPreviousPage()} onClick={() => table.previousPage()}>
                        {tg("button.previous", { defaultValue: "Previous" })}
                    </PaginationPrevious>
                    <PaginationList>
                        {dataTablePageNumbers(pageIndex + 1, pageCount).map((item, idx) =>
                            item === "gap" ? (
                                <PaginationGap key={`gap-${idx}`} />
                            ) : (
                                <PaginationPage
                                    key={item}
                                    current={item === pageIndex + 1}
                                    onClick={() => table.setPageIndex(item - 1)}
                                >
                                    {item}
                                </PaginationPage>
                            ),
                        )}
                    </PaginationList>
                    <PaginationNext disabled={!table.getCanNextPage()} onClick={() => table.nextPage()}>
                        {tg("button.next", { defaultValue: "Next" })}
                    </PaginationNext>
                </Pagination>
            )}
        </div>
    );
}
