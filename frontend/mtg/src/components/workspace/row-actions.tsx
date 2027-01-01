import { EllipsisHorizontalIcon } from "@heroicons/react/16/solid";
import type { MenuAt } from "src/components/context-menu";

/** What the count of a row wears, which makes room for {@link RowActions} */
export const ROW_COUNT =
    "text-xs tabular-nums pointer-coarse:mr-7 pointer-fine:group-hover/row:opacity-0 pointer-fine:group-has-focus-visible/row:opacity-0";

/** The properties for {@link RowActions} */
export type RowActionsProps = {
    /** What it opens, for a screen reader */
    label: string;
    /** Opens the menu of the row at a point */
    onMenu: (at: MenuAt) => void;
};

/**
 * Opens the menu of a row in a tree, in place of its count once the pointer is on the row. The row
 * is a `group/row` and positioned.
 *
 * @returns the button
 */
export function RowActions({ label, onMenu }: RowActionsProps) {
    return (
        <button
            type={"button"}
            aria-label={label}
            title={label}
            onClick={(event) => {
                const box = event.currentTarget.getBoundingClientRect();
                onMenu({ x: box.left, y: box.bottom + 4 });
            }}
            className={
                "absolute top-1/2 right-1 -translate-y-1/2 rounded-(--radius-control) p-1 text-zinc-500 hover:bg-lime-400/25 focus-visible:outline-2 focus-visible:outline-(--color-brand-500) dark:text-zinc-400 pointer-fine:opacity-0 pointer-fine:group-hover/row:opacity-100 pointer-fine:group-has-focus-visible/row:opacity-100"
            }
        >
            <EllipsisHorizontalIcon className={"size-4"} />
        </button>
    );
}
