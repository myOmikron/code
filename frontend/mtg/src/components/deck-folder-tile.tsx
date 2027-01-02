import { ArchiveBoxIcon, EllipsisHorizontalIcon, FolderIcon } from "@heroicons/react/20/solid";
import { Link } from "@tanstack/react-router";
import clsx from "clsx";
import { useTranslation } from "react-i18next";
import { CONTEXT_MENU_TARGET, contextMenuTrigger } from "src/components/context-menu";
import type { MenuAt } from "src/components/context-menu";
import type { FiledDrag } from "src/utils/folder-drag";
import { folderLabel } from "src/utils/deck-folders";
import type { FolderNode } from "src/utils/deck-folders";

/** How many faces a folder shows at most */
const FACES = 3;

/**
 * The properties for {@link DeckFolderTile}
 */
export type DeckFolderTileProps = {
    /** The folder and what lies in it */
    node: FolderNode;
    /** Opens the page's folder menu, at a point */
    onMenu: (node: FolderNode, at: MenuAt) => void;
    /** Dragging decks and folders into folders */
    drag: FiledDrag<"deck">;
};

/**
 * One folder to step into, with the faces of a few decks below it.
 *
 * @returns the tile
 */
export function DeckFolderTile({ node, onMenu, drag }: DeckFolderTileProps) {
    const [t] = useTranslation("deck");
    const [tg] = useTranslation();
    const archive = node.folder.kind === "Archive";
    const faces = node.allDecks
        .map((overview) => ({
            uuid: overview.deck.uuid,
            image: overview.commanders
                .map((commander) => commander.image_normal ?? commander.image_small)
                .find((image) => image != null),
        }))
        .filter((face) => face.image !== undefined)
        .slice(0, FACES);
    const trigger = archive ? {} : contextMenuTrigger((at) => onMenu(node, at));

    return (
        <li
            {...trigger}
            {...(archive
                ? {}
                : drag.source(
                      { kind: "folder", uuid: node.folder.uuid, from: node.folder.parent ?? null },
                      node.folder.name,
                  ))}
            {...drag.target(node.folder.uuid)}
            className={clsx(
                drag.isOver(node.folder.uuid) && "bg-lime-400/15 outline-2 outline-lime-500",
                drag.isDragged(node.folder.uuid) && "opacity-50",
                "relative flex items-center rounded-(--radius-card) bg-(--surface-card) shadow-(--shadow-card-sm) ring-1 ring-zinc-950/5 transition hover:shadow-(--shadow-card-md) hover:ring-lime-500/60 dark:ring-white/10 dark:hover:ring-lime-500/60",
                archive ? "opacity-75" : CONTEXT_MENU_TARGET,
            )}
        >
            <Link
                to={"/decks"}
                search={{ folder: node.folder.uuid }}
                className={"flex min-w-0 flex-1 items-center gap-3 rounded-(--radius-card) p-3"}
            >
                <span
                    aria-hidden={true}
                    className={
                        "flex size-10 shrink-0 items-center justify-center rounded-lg bg-lime-400/15 text-lime-700 *:size-5 dark:text-lime-300"
                    }
                >
                    {archive ? <ArchiveBoxIcon /> : <FolderIcon />}
                </span>
                <span className={"flex min-w-0 flex-1 flex-col"}>
                    <span className={"truncate text-sm/6 font-semibold text-zinc-950 dark:text-white"}>
                        {folderLabel(node.folder, tg("label.folder-archive"))}
                    </span>
                    <span className={"truncate text-xs text-zinc-500 tabular-nums dark:text-zinc-400"}>
                        {t("label.deck-count", { count: node.allDecks.length })}
                        {node.children.length > 0 &&
                            ` · ${t("label.subfolder-count", { count: node.children.length })}`}
                    </span>
                </span>
                {faces.length > 0 && (
                    <span className={"flex shrink-0 -space-x-3"}>
                        {faces.map((face) => (
                            <span
                                key={face.uuid}
                                className={"size-9 overflow-hidden rounded-full ring-2 ring-white dark:ring-zinc-900"}
                            >
                                <img
                                    src={face.image ?? ""}
                                    crossOrigin={"anonymous"}
                                    alt={""}
                                    loading={"lazy"}
                                    className={"h-full w-full scale-125 object-cover object-[center_22%]"}
                                />
                            </span>
                        ))}
                    </span>
                )}
            </Link>
            {!archive && (
                <button
                    type={"button"}
                    aria-label={tg("button.folder-actions")}
                    onClick={(event) => {
                        const box = event.currentTarget.getBoundingClientRect();
                        onMenu(node, { x: box.left, y: box.bottom + 4 });
                    }}
                    className={
                        "mr-2 shrink-0 rounded-full p-1 text-zinc-500 hover:bg-lime-400/15 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white"
                    }
                >
                    <EllipsisHorizontalIcon className={"size-5"} />
                </button>
            )}
        </li>
    );
}
