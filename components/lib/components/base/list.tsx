import React from "react";
import clsx from "clsx";

/**
 * Rows of a list divided by thin lines, such as a shopping or a todo list
 *
 * Each row is a {@link ListRow}: a leading control, a {@link ListContent} and {@link ListActions}.
 */
export function List(props: React.ComponentPropsWithoutRef<"ul">) {
    const { className, ...other } = props;
    return (
        <ul
            role={"list"}
            {...other}
            className={clsx(className, "flex flex-col divide-y divide-zinc-950/5 dark:divide-white/5")}
        />
    );
}

/**
 * The properties for {@link ListRow}
 */
export type ListRowProps = {
    /** The row is done: its title is struck through and recedes, for a bought item or a finished task */
    done?: boolean;
    /** The row is due or broken: its title turns red */
    alert?: boolean;
} & React.ComponentPropsWithoutRef<"li">;

/**
 * One row of a {@link List}: a leading control like a `Checkbox`, a {@link ListContent} and trailing
 * {@link ListActions}
 *
 * At least 44px tall, a finger's target.
 */
export function ListRow(props: ListRowProps) {
    const { done, alert, className, ...other } = props;

    return (
        <li
            data-done={done ? "" : undefined}
            data-alert={alert ? "" : undefined}
            {...other}
            className={clsx(
                className,
                "group/row flex min-h-11 items-center gap-3 px-3 py-2",
                "*:data-[slot=icon]:size-5 *:data-[slot=icon]:shrink-0 *:data-[slot=icon]:text-zinc-500 sm:*:data-[slot=icon]:size-4 dark:*:data-[slot=icon]:text-zinc-400",
            )}
        />
    );
}

/**
 * The text of a {@link ListRow}, a {@link ListTitle} over a {@link ListDetail}, filling the row
 */
export function ListContent(props: React.ComponentPropsWithoutRef<"div">) {
    const { className, ...other } = props;
    return <div {...other} className={clsx(className, "flex min-w-0 grow flex-col")} />;
}

/**
 * The main line of a {@link ListRow}
 */
export function ListTitle(props: React.ComponentPropsWithoutRef<"p">) {
    const { className, ...other } = props;

    return (
        <p
            {...other}
            className={clsx(
                className,
                "truncate text-base/6 font-medium text-zinc-950 transition-colors duration-150 sm:text-sm/6 dark:text-white",
                "group-data-done/row:text-zinc-400 group-data-done/row:line-through dark:group-data-done/row:text-zinc-500",
                "group-data-alert/row:text-red-600 dark:group-data-alert/row:text-red-400",
            )}
        />
    );
}

/**
 * The detail line under a {@link ListTitle}: an amount, a due date, who it belongs to
 */
export function ListDetail(props: React.ComponentPropsWithoutRef<"p">) {
    const { className, ...other } = props;
    return (
        <p {...other} className={clsx(className, "truncate text-sm/5 text-zinc-500 sm:text-xs/5 dark:text-zinc-400")} />
    );
}

/**
 * The trailing controls of a {@link ListRow}, such as a plain `Button` or a `Badge`
 */
export function ListActions(props: React.ComponentPropsWithoutRef<"div">) {
    const { className, ...other } = props;
    return <div {...other} className={clsx(className, "flex shrink-0 items-center gap-1.5")} />;
}
