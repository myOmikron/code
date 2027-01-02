import { LockClosedIcon } from "@heroicons/react/16/solid";
import clsx from "clsx";
import type { MouseEvent, ReactNode } from "react";
import { CONTEXT_MENU_TARGET, contextMenuTrigger } from "src/components/context-menu";
import type { MenuAt } from "src/components/context-menu";
import { useRowMark } from "src/components/workspace/explorer/explorer-context";
import { TREE_INDENT } from "src/components/workspace/explorer/explorer-folder";
import { ROW_COUNT, RowActions } from "src/components/workspace/row-actions";
import type { CardTarget } from "src/components/workspace/use-card-drop";
import type { DragSource } from "src/utils/folder-drag";

/** The properties for {@link ExplorerRow} */
export type ExplorerRowProps = {
    /** The id of what it shows, by which the keys find it */
    id: string;
    /** What it is called */
    name: string;
    /** What the tooltip says */
    title: string;
    /** The mark in front of the name, centred on the same spot in every row whatever its size */
    icon: ReactNode;
    /** Where it leads, for a new browser window */
    href: string;
    /** Opens it in place of following the link, `keep` after a double click */
    onOpen: (keep: boolean) => void;
    /** Opens its menu at a point */
    onMenu: (at: MenuAt) => void;
    /** What the button for the menu is called */
    menuLabel: string;
    /** How deep it lies */
    depth?: number;
    /** Whether it shows what is active in the Workspace */
    active?: boolean;
    /** Small marks between name and number, e.g. who else can see it */
    marks?: ReactNode;
    /** The number at its end */
    count?: ReactNode;
    /** Takes cards that are dropped on it */
    cards?: CardTarget;
    /** Whether it does not take the card that is being dragged */
    refuses?: boolean;
    /** Lets it be dragged into a folder */
    drag?: DragSource;
    /** Whether it is being dragged */
    dragged?: boolean;
};

/**
 * One thing in a section of the Explorer, on a single line. It is a link, so a new browser window
 * works as well.
 *
 * @returns the row
 */
export function ExplorerRow({
    id,
    name,
    title,
    icon,
    href,
    onOpen,
    onMenu,
    menuLabel,
    depth = 0,
    active = false,
    marks,
    count,
    cards,
    refuses = false,
    drag,
    dragged = false,
}: ExplorerRowProps) {
    const { marked, handlers } = useRowMark(id);
    const over = cards !== undefined && cards.over !== null;

    const open = (event: MouseEvent, keep: boolean) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey) return;
        event.preventDefault();
        onOpen(keep);
    };

    return (
        <li {...contextMenuTrigger(onMenu)} {...handlers} className={clsx("group/row relative", CONTEXT_MENU_TARGET)}>
            <a
                {...cards?.handlers}
                href={href}
                draggable={false}
                {...drag}
                data-drop-refused={refuses ? true : undefined}
                aria-current={active ? "true" : undefined}
                title={title}
                onClick={(event) => open(event, false)}
                onDoubleClick={(event) => open(event, true)}
                style={{ paddingLeft: `${1.5 + depth * TREE_INDENT}rem` }}
                className={clsx(
                    "flex items-center gap-1.5 rounded-(--radius-control) py-1 pr-2 text-sm select-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-(--color-brand-500)",
                    over
                        ? "bg-lime-400 text-zinc-950"
                        : active
                          ? "bg-(--color-brand-500)/15 text-(--color-accent)"
                          : clsx("text-zinc-950 dark:text-white", marked && "bg-lime-400/15"),
                    active && marked && "ring-1 ring-lime-500/60 ring-inset",
                    (refuses || dragged) && "opacity-40",
                )}
            >
                <span className={"flex size-4 shrink-0 items-center justify-center"}>{icon}</span>
                <span className={"min-w-0 flex-1 truncate"}>{name}</span>
                {marks}
                {refuses ? (
                    <LockClosedIcon className={"size-3.5 shrink-0"} />
                ) : (
                    <span className={clsx(ROW_COUNT, over ? "text-zinc-800" : "text-zinc-500 dark:text-zinc-400")}>
                        {count}
                    </span>
                )}
            </a>
            <RowActions label={menuLabel} onMenu={onMenu} />
        </li>
    );
}
