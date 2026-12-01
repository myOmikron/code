import type { RowData } from "@tanstack/react-table";
import {
    createColumnHelper,
    DataTable as CatalystDataTable,
    useDataTable,
    type DataTableColumnDef,
    type DataTableColumnMeta,
    type DataTableFeatures,
    type DataTableInstance,
    type DataTableProps,
    type UseDataTableParams,
    type UseDataTableResult,
} from "../base/data-table.tsx";
import { DataTable as ConsoleDataTable } from "../atlantis/data-table.tsx";
import { useLook } from "../../theme/theme-provider.tsx";

export type {
    DataTableColumnDef,
    DataTableColumnMeta,
    DataTableFeatures,
    DataTableInstance,
    DataTableProps,
    UseDataTableParams,
    UseDataTableResult,
};
export { createColumnHelper, useDataTable };

/**
 * Renders a table from {@link useDataTable}: a `Table` with one sortable header per column, followed by the
 * page navigation once there is more than one page
 *
 * A column's `meta.className` goes on each of its cells, `meta.headerClassName` on its header.
 *
 * @example
 * ```tsx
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
    return useLook() === "atlantis" ? <ConsoleDataTable {...props} /> : <CatalystDataTable {...props} />;
}
