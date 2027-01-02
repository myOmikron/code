import { ChevronRightIcon, EllipsisHorizontalIcon } from "@heroicons/react/20/solid";
import { Link } from "@tanstack/react-router";
import clsx from "clsx";
import { useTranslation } from "react-i18next";
import type { MenuAt } from "src/components/context-menu";
import type { FiledDrag } from "src/utils/folder-drag";
import { folderLabel } from "src/utils/deck-folders";
import type { FolderNode } from "src/utils/deck-folders";

/**
 * The properties for {@link DeckFolderPath}
 */
export type DeckFolderPathProps = {
    /** The open folder, `null` for the decks on no shelf */
    node: FolderNode | null;
    /** Opens the page's folder menu, at a point */
    onMenu: (node: FolderNode, at: MenuAt) => void;
    /** Dragging decks and folders into folders */
    drag: FiledDrag<"deck">;
};

/**
 * Where in the folders the page stands, every step above a way back up.
 *
 * @returns the path
 */
export function DeckFolderPath({ node, onMenu, drag }: DeckFolderPathProps) {
    const [t] = useTranslation("deck");
    const [tg] = useTranslation();
    const archive = tg("label.folder-archive");
    const above = node?.path.slice(0, -1) ?? [];

    return (
        <nav aria-label={t("accessibility.folder-path")} className={"flex items-center gap-2"}>
            <ol className={"flex min-w-0 flex-wrap items-center gap-x-1 gap-y-0.5 text-base/7"}>
                {[null, ...above].map((folder) => (
                    <li key={folder?.uuid ?? "top"} className={"flex min-w-0 items-center gap-1"}>
                        <Link
                            to={"/decks"}
                            search={{ folder: folder?.uuid }}
                            {...drag.target(folder?.uuid ?? null)}
                            className={clsx(
                                "truncate rounded px-1 text-zinc-500 hover:text-(--color-accent) hover:underline dark:text-zinc-400",
                                drag.isOver(folder?.uuid ?? null) && "bg-lime-400/15 outline-2 outline-lime-500",
                            )}
                        >
                            {folder === null ? t("label.all-decks") : folderLabel(folder, archive)}
                        </Link>
                        <ChevronRightIcon
                            aria-hidden={true}
                            className={"size-4 shrink-0 text-zinc-400 dark:text-zinc-500"}
                        />
                    </li>
                ))}
                <li className={"min-w-0"}>
                    <h2 aria-current={"page"} className={"truncate font-semibold text-zinc-950 dark:text-white"}>
                        {node === null ? tg("label.folder-none") : folderLabel(node.folder, archive)}
                    </h2>
                </li>
            </ol>
            {node !== null && node.folder.kind !== "Archive" && (
                <button
                    type={"button"}
                    aria-label={tg("button.folder-actions")}
                    onClick={(event) => {
                        const box = event.currentTarget.getBoundingClientRect();
                        onMenu(node, { x: box.left, y: box.bottom + 4 });
                    }}
                    className={
                        "shrink-0 rounded-full p-1 text-zinc-500 hover:bg-lime-400/15 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white"
                    }
                >
                    <EllipsisHorizontalIcon className={"size-5"} />
                </button>
            )}
        </nav>
    );
}
