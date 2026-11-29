import React from "react";
import clsx from "clsx";
import { Link, LinkProps } from "@tanstack/react-router";
import { ChevronDownIcon, ChevronUpDownIcon, ChevronUpIcon } from "@heroicons/react/16/solid";
import { LABEL } from "./shape.ts";

/**
 * Which way a sortable column is ordered right now
 */
export type TableSortDirection = "asc" | "desc" | undefined;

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
};

const TableContext = React.createContext<TableContextType>({ dense: false, striped: false, stacked: false });

/**
 * The properties for {@link Table}
 */
export type TableProps = {
    /** Rows tighter from `sm` on; below it rows stay 44px tall for the finger */
    dense?: boolean;
    /** Every second row on a faint teal wash */
    striped?: boolean;
    /**
     * Below `sm` every row becomes a stack of its cells, each led by its {@link TableCellProps.label};
     * the head is hidden there. Without it a wide table scrolls sideways inside its own box
     */
    stacked?: boolean;
    /** Additional classes for the scrolling box around the table */
    className?: string;
    /** A {@link TableHead} and a {@link TableBody} */
    children?: React.ReactNode;
};

/**
 * A data table on the console: Michroma labels as the head, teal hairlines between the rows
 *
 * On phones a table either scrolls sideways inside its own box, without dragging the page along,
 * or with `stacked` shows each row as a stack of labelled cells.
 */
export function Table(props: TableProps) {
    const { dense = false, striped = false, stacked = false } = props;

    return (
        <TableContext.Provider value={{ dense, striped, stacked }}>
            <div
                className={clsx(
                    props.className,
                    "overflow-x-auto overscroll-x-contain",
                    stacked ? "sm:whitespace-nowrap" : "whitespace-nowrap",
                )}
            >
                <table className={clsx("text-atl-ink min-w-full text-left text-sm/5", stacked && "max-sm:block")}>
                    {props.children}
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
    const { stacked } = React.useContext(TableContext);

    return <thead {...other} className={clsx(className, stacked && "max-sm:hidden")} />;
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
    to?: LinkProps["to"];
    /** The route's path parameters */
    params?: LinkProps["params"];
    /** The route's search parameters */
    search?: LinkProps["search"];
    /** The link's name, read out instead of the row */
    title?: string;
};

const TableRowContext = React.createContext<TableRowContextType>({});

/**
 * The properties for {@link TableRow}
 */
export type TableRowProps = {
    /** The route the row leads to, the whole row is the link */
    to?: LinkProps["to"];
    /** The route's path parameters */
    params?: LinkProps["params"];
    /** The route's search parameters */
    search?: LinkProps["search"];
    /** The link's name, read out instead of the row */
    title?: string;
    /** The selected row, filled teal */
    current?: boolean;
} & Omit<React.ComponentPropsWithoutRef<"tr">, "title">;

/**
 * A row of a {@link Table}, optionally a link to a route
 *
 * A linked row washes teal on hover and lights brighter while pressed; the focus outline goes
 * around the whole row.
 */
export function TableRow(props: TableRowProps) {
    const { to, params, search, title, current, className, ...other } = props;
    const { striped, stacked } = React.useContext(TableContext);

    return (
        <TableRowContext.Provider value={{ to, params, search, title }}>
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
 * The properties for {@link TableHeader}
 */
export type TableHeaderProps = {
    /** The column can be ordered by */
    sortable?: boolean;
    /** Which way it is ordered right now, `undefined` while it is not the key */
    direction?: TableSortDirection;
    /** Called with the click when the header is tapped */
    onSort?: (event: React.MouseEvent<HTMLButtonElement>) => void;
} & React.ComponentPropsWithoutRef<"th">;

/**
 * A column's name in the {@link TableHead}, in Michroma capitals
 *
 * A sortable header is a button showing its order, and announces it with `aria-sort`; its touch
 * target is 44px tall below `sm`.
 */
export function TableHeader(props: TableHeaderProps) {
    const { sortable, direction, onSort, className, children, ...other } = props;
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
export type TableCellProps = {
    /** The column's name, which leads the cell below `sm` in a `stacked` {@link Table} */
    label?: React.ReactNode;
} & React.ComponentPropsWithoutRef<"td">;

/**
 * A value in a {@link TableRow}
 */
export function TableCell(props: TableCellProps) {
    const { label, className, children, ...other } = props;
    const { dense, striped, stacked } = React.useContext(TableContext);
    const { to, params, search, title } = React.useContext(TableRowContext);
    const [cell, setCell] = React.useState<HTMLElement | null>(null);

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
