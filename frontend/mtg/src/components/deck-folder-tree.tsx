import {
    ArchiveBoxIcon,
    ChevronRightIcon,
    EllipsisHorizontalIcon,
    FolderIcon,
    FolderMinusIcon,
    FolderOpenIcon,
    RectangleStackIcon,
} from "@heroicons/react/20/solid";
import { Link } from "@tanstack/react-router";
import clsx from "clsx";
import { useEffect } from "react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { CONTEXT_MENU_TARGET, contextMenuTrigger } from "src/components/context-menu";
import type { MenuAt } from "src/components/context-menu";
import { useFolderCollapse } from "src/utils/deck-folder-collapse";
import type { FolderDrag } from "src/utils/deck-folder-drag";
import { UNFILED, flattenTree, folderLabel } from "src/utils/deck-folders";
import type { FolderNode } from "src/utils/deck-folders";

/** How long something is held over a folded folder before it opens, in ms */
const OPEN_DELAY = 600;

/** How far each level of the tree is set in, in rem */
const INDENT = 1;

/** One line of the tree */
type TreeLine = {
    /** The folder it opens, {@link UNFILED}, or `null` for all decks */
    target: string | null;
    /** What it is called */
    label: string;
    /** How many decks it stands for */
    count: number;
    /** The mark in front of the label */
    icon: ReactNode;
    /** How deep it lies */
    depth: number;
    /** Whether it steps back behind the account's own folders */
    muted?: boolean;
    /** The folder, for the lines that are one */
    node?: FolderNode;
};

/**
 * The properties for {@link DeckFolderTree}
 */
export type DeckFolderTreeProps = {
    /** The account whose folders these are, for remembering what is folded */
    accountUuid: string | null;
    /** The folders at the top, the archive among them */
    tree: Array<FolderNode>;
    /** How many decks there are in total */
    total: number;
    /** How many of them are on no shelf */
    unfiled: number;
    /** The open folder's id, {@link UNFILED}, or `null` for all decks */
    current: string | null;
    /** The folders the open one lies in, itself included */
    currentPath: Array<string>;
    /** Called when a place in the tree was picked */
    onPick: () => void;
    /** Opens the page's folder menu, at a point */
    onMenu: (node: FolderNode, at: MenuAt) => void;
    /** Dragging decks and folders into folders */
    drag: FolderDrag;
};

/**
 * Every folder at a glance, next to the decks of the open one.
 *
 * The number behind a folder counts the decks below it too, so a folded branch
 * still tells what it holds.
 *
 * @returns the tree
 */
export function DeckFolderTree({
    accountUuid,
    tree,
    total,
    unfiled,
    current,
    currentPath,
    onPick,
    onMenu,
    drag,
}: DeckFolderTreeProps) {
    const [t] = useTranslation("deck");
    const [tg] = useTranslation();
    const { collapsed, toggle, reveal } = useFolderCollapse(accountUuid);

    const above = currentPath.slice(0, -1).join(",");
    useEffect(() => {
        if (above !== "") reveal(above.split(","));
    }, [above, reveal]);

    const hovered =
        flattenTree(tree).find((node) => node.children.length > 0 && drag.isOver(node.folder.uuid))?.folder.uuid ??
        null;
    useEffect(() => {
        if (hovered === null) return;
        const timer = window.setTimeout(() => reveal([hovered]), OPEN_DELAY);
        return () => window.clearTimeout(timer);
    }, [hovered, reveal]);

    /**
     * Draws one line of the tree
     *
     * @param line what the line shows and where it leads
     *
     * @returns the line
     */
    function row(line: TreeLine) {
        const active = line.target === current;
        const node = line.node;
        const folds = node !== undefined && node.children.length > 0;
        const menu = node !== undefined && node.folder.kind !== "Archive" ? node : null;
        const trigger = menu === null ? {} : contextMenuTrigger((at) => onMenu(menu, at));
        return (
            <div
                {...trigger}
                {...(menu === null
                    ? {}
                    : drag.source(
                          { kind: "folder", uuid: menu.folder.uuid, from: menu.folder.parent ?? null },
                          line.label,
                      ))}
                {...drag.target(line.target)}
                style={{ paddingLeft: `${line.depth * INDENT}rem` }}
                className={clsx(
                    "group/row flex items-center rounded-lg pr-1 text-sm/6",
                    menu !== null && CONTEXT_MENU_TARGET,
                    drag.isOver(line.target) && "outline-2 -outline-offset-2 outline-lime-500",
                    line.target !== null && drag.isDragged(line.target) && "opacity-50",
                    active
                        ? "bg-lime-400/20 font-medium text-zinc-950 dark:bg-lime-400/15 dark:text-white"
                        : "text-zinc-700 hover:bg-zinc-950/5 dark:text-zinc-300 dark:hover:bg-white/5",
                )}
            >
                {folds ? (
                    <button
                        type={"button"}
                        aria-expanded={!collapsed(node.folder.uuid)}
                        aria-label={t("accessibility.toggle-folder", { name: line.label })}
                        onClick={() => toggle(node.folder.uuid)}
                        className={
                            "shrink-0 rounded p-1 text-zinc-500 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white"
                        }
                    >
                        <ChevronRightIcon
                            className={clsx("size-4 transition-transform", !collapsed(node.folder.uuid) && "rotate-90")}
                        />
                    </button>
                ) : (
                    <span className={"w-6 shrink-0"} />
                )}
                <Link
                    to={"/decks"}
                    search={{ folder: line.target ?? undefined }}
                    aria-current={active ? "page" : undefined}
                    title={line.label}
                    onClick={onPick}
                    className={"flex min-w-0 flex-1 items-center gap-2 py-1.5"}
                >
                    <span
                        aria-hidden={true}
                        className={clsx(
                            "shrink-0 *:size-4",
                            active ? "text-lime-700 dark:text-lime-300" : "text-zinc-500 dark:text-zinc-400",
                        )}
                    >
                        {line.icon}
                    </span>
                    <span
                        className={clsx(
                            "truncate",
                            line.muted === true && !active && "text-zinc-500 dark:text-zinc-400",
                        )}
                    >
                        {line.label}
                    </span>
                </Link>
                <span className={"relative flex h-6 min-w-7 shrink-0 items-center justify-end"}>
                    <span
                        className={clsx(
                            "text-xs font-normal text-zinc-500 tabular-nums dark:text-zinc-400",
                            menu !== null && "group-hover/row:opacity-0 group-has-focus-visible/row:opacity-0",
                        )}
                    >
                        {line.count}
                    </span>
                    {menu !== null && (
                        <button
                            type={"button"}
                            aria-label={tg("button.folder-actions")}
                            onClick={(event) => {
                                const box = event.currentTarget.getBoundingClientRect();
                                onMenu(menu, { x: box.left, y: box.bottom + 4 });
                            }}
                            className={
                                "absolute inset-y-0 right-0 rounded p-0.5 text-zinc-500 opacity-0 group-hover/row:opacity-100 group-has-focus-visible/row:opacity-100 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white"
                            }
                        >
                            <EllipsisHorizontalIcon className={"size-4"} />
                        </button>
                    )}
                </span>
            </div>
        );
    }

    /**
     * Draws folders lying in the same place, with what is unfolded below them
     *
     * @param nodes the folders
     * @param depth how deep they lie
     *
     * @returns the list
     */
    function level(nodes: Array<FolderNode>, depth: number): ReactNode {
        return (
            <ul className={"flex flex-col gap-0.5"}>
                {nodes.map((node) => {
                    const open = node.children.length > 0 && !collapsed(node.folder.uuid);
                    const archive = node.folder.kind === "Archive";
                    return (
                        <li key={node.folder.uuid} className={"flex flex-col gap-0.5"}>
                            {row({
                                target: node.folder.uuid,
                                label: folderLabel(node.folder, tg("label.folder-archive")),
                                count: node.allDecks.length,
                                icon: archive ? <ArchiveBoxIcon /> : open ? <FolderOpenIcon /> : <FolderIcon />,
                                depth,
                                muted: archive,
                                node,
                            })}
                            {open && level(node.children, depth + 1)}
                        </li>
                    );
                })}
            </ul>
        );
    }

    return (
        <nav aria-label={t("accessibility.folder-tree")} className={"flex flex-col gap-0.5"}>
            {row({
                target: null,
                label: t("label.all-decks"),
                count: total,
                icon: <RectangleStackIcon />,
                depth: 0,
            })}
            {level(
                tree.filter((node) => node.folder.kind !== "Archive"),
                0,
            )}
            <span className={"my-1 h-px bg-zinc-950/5 dark:bg-white/10"} />
            {row({
                target: UNFILED,
                label: tg("label.folder-none"),
                count: unfiled,
                icon: <FolderMinusIcon />,
                depth: 0,
                muted: true,
            })}
            {level(
                tree.filter((node) => node.folder.kind === "Archive"),
                0,
            )}
        </nav>
    );
}
