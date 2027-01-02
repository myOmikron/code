import { ChevronRightIcon } from "@heroicons/react/16/solid";
import clsx from "clsx";
import type { ComponentType, ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { CONTEXT_MENU_TARGET, contextMenuTrigger } from "src/components/context-menu";
import type { MenuAt } from "src/components/context-menu";
import { useRowMark } from "src/components/workspace/explorer/explorer-context";
import { ROW_COUNT, RowActions } from "src/components/workspace/row-actions";
import type { DragSource } from "src/utils/folder-drag";

/** How far each level of a tree is set in, in rem */
export const TREE_INDENT = 0.875;

/** The properties for {@link ExplorerFolder} */
export type ExplorerFolderProps = {
    /** Which folder it is, found again in `data-folder` on everything that lies in it */
    id: string;
    /** What it is called */
    label: string;
    /** The mark in front of the label */
    icon: ComponentType<{ className?: string }>;
    /** How many things lie in it and in the folders below it */
    count: number;
    /** How deep it lies */
    depth: number;
    /** Whether it shows what lies in it */
    open: boolean;
    /** Folds it shut, or opens it */
    onToggle: () => void;
    /** Opens its menu at a point, left out for a folder that has none */
    onMenu?: (at: MenuAt) => void;
    /** Lets it be dragged, left out for a folder that stays where it is */
    drag?: DragSource;
    /** Whether it is being dragged */
    dragged?: boolean;
    /** Whether something that fits is held over it */
    over?: boolean;
    /** What lies in it */
    children: ReactNode;
};

/**
 * One folder in a section of the Explorer with what lies in it
 *
 * @returns the folder
 */
export function ExplorerFolder({
    id,
    label,
    icon: Icon,
    count,
    depth,
    open,
    onToggle,
    onMenu,
    drag,
    dragged = false,
    over = false,
    children,
}: ExplorerFolderProps) {
    const [t] = useTranslation("deck");
    const { marked, handlers } = useRowMark(id);
    return (
        <li
            data-folder={id}
            className={clsx(
                "rounded-(--radius-control)",
                dragged && "opacity-50",
                over && "bg-lime-400/15 outline-2 -outline-offset-2 outline-lime-500",
            )}
        >
            <div
                {...(onMenu === undefined ? {} : contextMenuTrigger(onMenu))}
                {...handlers}
                className={clsx("group/row relative", onMenu !== undefined && CONTEXT_MENU_TARGET)}
            >
                <div
                    {...drag}
                    role={"button"}
                    tabIndex={0}
                    aria-expanded={open}
                    title={label}
                    onClick={onToggle}
                    onKeyDown={(event) => {
                        if (event.key !== "Enter" && event.key !== " ") return;
                        event.preventDefault();
                        onToggle();
                    }}
                    style={{ paddingLeft: `${0.25 + depth * TREE_INDENT}rem` }}
                    className={clsx(
                        "flex w-full cursor-default items-center gap-1.5 rounded-(--radius-control) py-1 pr-2 text-left text-sm text-zinc-700 select-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-(--color-brand-500) dark:text-zinc-300",
                        marked && "bg-lime-400/15",
                    )}
                >
                    <ChevronRightIcon className={clsx("size-4 shrink-0 transition-transform", open && "rotate-90")} />
                    <Icon className={"size-4 shrink-0 text-zinc-500 dark:text-zinc-400"} />
                    <span className={"min-w-0 flex-1 truncate font-medium"}>{label}</span>
                    <span
                        className={clsx(
                            "text-zinc-500 dark:text-zinc-400",
                            onMenu === undefined ? "text-xs tabular-nums" : ROW_COUNT,
                        )}
                    >
                        {count}
                    </span>
                </div>
                {onMenu !== undefined && <RowActions label={t("button.folder-actions")} onMenu={onMenu} />}
            </div>
            {open && <ul>{children}</ul>}
        </li>
    );
}
