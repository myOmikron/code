import React from "react";
import clsx from "clsx";
import { Link } from "@tanstack/react-router";
import { ChevronDownIcon, ChevronUpDownIcon, ChevronUpIcon } from "@heroicons/react/16/solid";
import { LABEL } from "./shape.ts";
import type {
    TableCellProps as CatalystTableCellProps,
    TableHeaderProps as CatalystTableHeaderProps,
    TableProps as CatalystTableProps,
    TableRowProps as CatalystTableRowProps,
} from "../base/table.tsx";

/**
 * How a {@link Table} lays out its rows, shared with its parts
 */
type TableContextType = {
    /** Rows tighter from `sm` on */
    dense: boolean;
    /** Every second row on a faint teal wash */
    striped: boolean;
    /** Below `sm` every row is a stack of its cells */
    stacked: boolean;
    /** The head stays put while the body scrolls */
    stickyHeader: boolean;
    /** Which columns are shown, by column `name`; missing means visible */
    columnVisibility: Record<string, boolean>;
};

const TableContext = React.createContext<TableContextType>({
    dense: false,
    striped: false,
    stacked: false,
    stickyHeader: false,
    columnVisibility: {},
});

/**
 * The properties for {@link Table}: the Catalyst ones, `bleed` and `grid` have no look here
 */
export type TableProps = CatalystTableProps & {
    /**
     * Below `sm` every row becomes a stack of its cells, each led by its {@link TableCellProps.label};
     * the head is hidden there. Without it a wide table scrolls sideways inside its own box
     */
    stacked?: boolean;
};

/**
 * A data table on the console: Michroma labels as the head, teal hairlines between the rows
 *
 * On phones a table either scrolls sideways inside its own box, without dragging the page along,
 * or with `stacked` shows each row as a stack of labelled cells.
 */
export function Table(props: TableProps) {
    const {
        dense = false,
        striped = false,
        stacked = false,
        stickyHeader = false,
        columnVisibility = {},
        scrollable = true,
        bleed: _bleed,
        grid: _grid,
        className,
        children,
        ...other
    } = props;
    const context = React.useMemo(
        () => ({ dense, striped, stacked, stickyHeader, columnVisibility }),
        [dense, striped, stacked, stickyHeader, columnVisibility],
    );

    return (
        <TableContext.Provider value={context}>
            <div
                {...other}
                className={clsx(
                    className,
                    scrollable && "overflow-x-auto overscroll-x-contain",
                    scrollable && (stacked ? "sm:whitespace-nowrap" : "whitespace-nowrap"),
                )}
            >
                <table className={clsx("text-atl-ink min-w-full text-left text-sm/5", stacked && "max-sm:block")}>
                    {children}
                </table>
            </div>
        </TableContext.Provider>
    );
}

/**
 * The head of a {@link Table}, one {@link TableRow} of {@link TableHeader}s
 */
export function TableHead(props: React.ComponentPropsWithoutRef<"thead">) {
    const { className, ...other } = props;
    const { stacked, stickyHeader } = React.useContext(TableContext);

    return (
        <thead
            {...other}
            className={clsx(className, stacked && "max-sm:hidden", stickyHeader && "bg-atl-panel sticky top-0 z-10")}
        />
    );
}

/**
 * The body of a {@link Table}, its {@link TableRow}s
 */
export function TableBody(props: React.ComponentPropsWithoutRef<"tbody">) {
    const { className, ...other } = props;
    const { stacked } = React.useContext(TableContext);

    return <tbody {...other} className={clsx(className, stacked && "max-sm:block")} />;
}

/**
 * The link of a {@link TableRow}, which every one of its cells carries
 */
type TableRowContextType = {
    /** The route the row leads to */
    href?: CatalystTableRowProps["href"];
    /** The route's path parameters */
    params?: CatalystTableRowProps["params"];
    /** The route's search parameters */
    search?: CatalystTableRowProps["search"];
    /** Where the link opens */
    target?: string;
    /** The link's name, read out instead of the row */
    title?: string;
};

const TableRowContext = React.createContext<TableRowContextType>({});

/**
 * The properties for {@link TableRow}: the Catalyst ones
 */
export type TableRowProps = CatalystTableRowProps & {
    /** The selected row, filled teal */
    current?: boolean;
};

/**
 * A row of a {@link Table}, optionally a link to a route
 *
 * A linked row washes teal on hover and lights brighter while pressed; the focus outline goes
 * around the whole row.
 */
export function TableRow(props: TableRowProps) {
    const { href, params, search, target, title, current, className, ...other } = props;
    const { striped, stacked } = React.useContext(TableContext);
    const to = href;

    return (
        <TableRowContext.Provider value={{ href, params, search, target, title }}>
            <tr
                data-current={current ? "" : undefined}
                {...other}
                className={clsx(
                    className,
                    "group/row",
                    current ? "bg-atl-frame text-atl-on" : striped && "even:bg-atl-wash",
                    to && !current && "hover:bg-atl-wash active:bg-atl-wash-high",
                    to && current && "active:bg-atl-cyan",
                    to &&
                        "has-[[data-row-link]:focus-visible]:outline-atl-cyan has-[[data-row-link]:focus-visible]:outline-1 has-[[data-row-link]:focus-visible]:-outline-offset-1",
                    stacked && "max-sm:border-atl-edge max-sm:flex max-sm:flex-col max-sm:border-b max-sm:py-2",
                )}
            />
        </TableRowContext.Provider>
    );
}

/**
 * The properties for {@link TableHeader}: the Catalyst ones
 */
export type TableHeaderProps = CatalystTableHeaderProps;

/**
 * A column's name in the {@link TableHead}, in Michroma capitals
 *
 * A sortable header is a button showing its order, and announces it with `aria-sort`; its touch
 * target is 44px tall below `sm`.
 */
export function TableHeader(props: TableHeaderProps) {
    const { name, sortable, direction, onSort, className, children, ...other } = props;
    const { columnVisibility } = React.useContext(TableContext);
    if (name !== undefined && columnVisibility[name] === false) return null;

    const cell = clsx(
        className,
        LABEL,
        "border-atl-line text-atl-mute relative border-b-2 px-3 py-2.5 font-normal first:pl-0 last:pr-0",
    );

    if (!sortable) {
        return (
            <th {...other} className={cell}>
                {children}
            </th>
        );
    }

    const Icon = direction === "asc" ? ChevronUpIcon : direction === "desc" ? ChevronDownIcon : ChevronUpDownIcon;

    return (
        <th
            {...other}
            aria-sort={direction === "asc" ? "ascending" : direction === "desc" ? "descending" : undefined}
            className={cell}
        >
            <button
                type={"button"}
                onClick={onSort}
                className={clsx(
                    "relative -mx-1 inline-flex cursor-pointer items-center gap-1 px-1 uppercase outline-none",
                    "after:absolute after:inset-x-0 after:-inset-y-3.5 sm:after:hidden",
                    "focus-visible:outline-atl-cyan hover:text-atl-ink active:text-atl-cyan focus-visible:outline-1",
                    direction && "text-atl-ink",
                )}
            >
                {children}
                <Icon aria-hidden={"true"} className={clsx("size-3.5", !direction && "opacity-50")} />
            </button>
        </th>
    );
}

/**
 * The properties for {@link TableCell}
 */
export type TableCellProps = CatalystTableCellProps & {
    /** The column's name, which leads the cell below `sm` in a `stacked` {@link Table} */
    label?: React.ReactNode;
};

/**
 * A value in a {@link TableRow}
 */
export function TableCell(props: TableCellProps) {
    const { name, label, className, children, ...other } = props;
    const { dense, striped, stacked, columnVisibility } = React.useContext(TableContext);
    const { href: to, params, search, target, title } = React.useContext(TableRowContext);
    const [cell, setCell] = React.useState<HTMLElement | null>(null);

    if (name !== undefined && columnVisibility[name] === false) return null;

    return (
        <td
            ref={to ? setCell : undefined}
            {...other}
            className={clsx(
                className,
                "relative px-3 py-3 first:pl-0 last:pr-0",
                !striped && "border-atl-edge border-b",
                dense && "sm:py-2",
                stacked &&
                    "max-sm:block max-sm:border-0 max-sm:px-0 max-sm:py-1 max-sm:has-[[data-slot=cell-label]]:grid max-sm:has-[[data-slot=cell-label]]:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] max-sm:has-[[data-slot=cell-label]]:items-baseline max-sm:has-[[data-slot=cell-label]]:gap-3",
            )}
        >
            {to && (
                <Link
                    data-row-link={""}
                    to={to}
                    params={params}
                    search={search}
                    target={target}
                    aria-label={title}
                    tabIndex={cell?.previousElementSibling === null ? 0 : -1}
                    className={"absolute inset-0 outline-none"}
                />
            )}
            {stacked && label !== undefined && (
                <span
                    data-slot={"cell-label"}
                    className={clsx(
                        LABEL,
                        "text-atl-mute group-data-current/row:text-atl-on/70 whitespace-normal sm:hidden",
                    )}
                >
                    {label}
                </span>
            )}
            {stacked && label !== undefined ? <span className={"min-w-0"}>{children}</span> : children}
        </td>
    );
}
