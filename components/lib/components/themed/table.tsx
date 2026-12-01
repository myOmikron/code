import React from "react";
import {
    Table as CatalystTable,
    TableBody as CatalystTableBody,
    TableCell as CatalystTableCell,
    TableHead as CatalystTableHead,
    TableHeader as CatalystTableHeader,
    TableRow as CatalystTableRow,
    type TableCellProps,
    type TableHeaderProps,
    type TableProps,
    type TableRowProps,
    type TableSortDirection,
} from "../base/table.tsx";
import {
    Table as ConsoleTable,
    TableBody as ConsoleTableBody,
    TableCell as ConsoleTableCell,
    TableHead as ConsoleTableHead,
    TableHeader as ConsoleTableHeader,
    TableRow as ConsoleTableRow,
} from "../atlantis/table.tsx";
import { themed } from "../../theme/themed.tsx";

export type { TableCellProps, TableHeaderProps, TableProps, TableRowProps, TableSortDirection };

/**
 * A data table
 *
 * @example
 * ```tsx
 * <Table>
 *     <TableHead>
 *         <TableRow>
 *             <TableHeader>Name</TableHeader>
 *         </TableRow>
 *     </TableHead>
 *     <TableBody>
 *         <TableRow href={"/users/$id"} params={{ id: user.id }}>
 *             <TableCell>Lindsay Walton</TableCell>
 *         </TableRow>
 *     </TableBody>
 * </Table>
 * ```
 */
export const Table = themed<TableProps>("Table", { catalyst: CatalystTable, atlantis: ConsoleTable });

/**
 * The header section of a {@link Table}
 */
export const TableHead = themed<React.ComponentPropsWithoutRef<"thead">>("TableHead", {
    catalyst: CatalystTableHead,
    atlantis: ConsoleTableHead,
});

/**
 * The body section of a {@link Table}
 */
export const TableBody = themed<React.ComponentPropsWithoutRef<"tbody">>("TableBody", {
    catalyst: CatalystTableBody,
    atlantis: ConsoleTableBody,
});

/**
 * A row within a {@link Table}, the whole row a link with `href`
 */
export const TableRow = themed<TableRowProps>("TableRow", { catalyst: CatalystTableRow, atlantis: ConsoleTableRow });

/**
 * A header cell within a {@link TableHead} row, a button that sorts while `sortable`
 */
export const TableHeader = themed<TableHeaderProps>("TableHeader", {
    catalyst: CatalystTableHeader,
    atlantis: ConsoleTableHeader,
});

/**
 * A data cell within a {@link TableRow}
 */
export const TableCell = themed<TableCellProps>("TableCell", {
    catalyst: CatalystTableCell,
    atlantis: ConsoleTableCell,
});
