import React from "react";
import clsx from "clsx";
import type { RowData } from "@tanstack/react-table";
import { useTranslation } from "react-i18next";
import { ChevronLeftIcon, ChevronRightIcon } from "@heroicons/react/16/solid";
import { Button } from "./button.tsx";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "./table.tsx";
import { dataTablePageNumbers, type DataTableProps } from "../base/data-table.tsx";

/**
 * The Atlantis look of a `DataTable`: a {@link Table} driven by the TanStack Table of `useDataTable`,
 * headers that sort, the rows of one page, the pages below
 *
 * A column that can be sorted gets a header button that shows and announces its order; the third tap
 * goes back to the initial order. The pages are numbered from `sm` on, below it the buttons frame a
 * `3 // 12` readout so the row fits a phone. With one page there is no navigation.
 */
export function DataTable<Row extends RowData>(props: DataTableProps<Row>) {
    const { table, groupBy, rowHref, rowParams, rowSearch, className, ...tableProps } = props;
    const [tg] = useTranslation();
    const { rows } = table.getRowModel();
    const groupColumn = groupBy?.[0];
    const columnCount = table.getVisibleLeafColumns().length;

    const pageIndex = table.state.pagination.pageIndex;
    const pageCount = table.getPageCount();

    return (
        <div className={clsx(className, "flex flex-col gap-4")}>
            <Table {...tableProps}>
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
                                        onSort={sortable ? () => header.column.toggleSorting() : undefined}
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
                    {rows.map((row, index) => {
                        const boundary =
                            groupColumn !== undefined &&
                            index > 0 &&
                            row.getValue(groupColumn) !== rows[index - 1]!.getValue(groupColumn);

                        return (
                            <React.Fragment key={row.id}>
                                {boundary && (
                                    <tr aria-hidden={"true"} data-slot={"data-table-group-separator"}>
                                        <td
                                            colSpan={columnCount}
                                            className={"border-atl-frame-deep h-0 border-t-2 p-0"}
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
                                            className={clsx(
                                                cell.column.columnDef.meta?.className,
                                                "overflow-hidden text-ellipsis",
                                            )}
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
                <nav
                    aria-label={tg("accessibility.pagination", { defaultValue: "Page navigation" })}
                    className={"flex items-center justify-between gap-2"}
                >
                    <Button
                        variant={"plain"}
                        disabled={!table.getCanPreviousPage()}
                        onClick={() => table.previousPage()}
                    >
                        <ChevronLeftIcon data-slot={"icon"} />
                        {tg("button.previous", { defaultValue: "Previous" })}
                    </Button>
                    <span className={"text-atl-mute text-sm tracking-wider tabular-nums sm:hidden"}>
                        <span className={"text-atl-ink"}>{pageIndex + 1}</span> {"//"} {pageCount}
                    </span>
                    <ul className={"flex items-center gap-1.5 max-sm:hidden"}>
                        {dataTablePageNumbers(pageIndex + 1, pageCount).map((page, index) =>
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
                        {tg("button.next", { defaultValue: "Next" })}
                        <ChevronRightIcon data-slot={"icon"} />
                    </Button>
                </nav>
            )}
        </div>
    );
}
