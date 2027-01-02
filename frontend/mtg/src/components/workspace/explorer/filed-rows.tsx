import { ArchiveBoxIcon, FolderIcon } from "@heroicons/react/16/solid";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import type { MenuAt } from "src/components/context-menu";
import { useExplorer } from "src/components/workspace/explorer/explorer-context";
import type { RowActions } from "src/components/workspace/explorer/explorer-context";
import { ExplorerFolder } from "src/components/workspace/explorer/explorer-folder";
import type { FolderDialogs } from "src/components/workspace/explorer/folder-menus";
import type { SectionDrag } from "src/components/workspace/explorer/use-section-drag";
import type { FiledFolder, TreeNode } from "src/utils/folders";

/** The properties for {@link FiledRows} */
export type FiledRowsProps<F extends FiledFolder, T> = {
    /** The folders */
    nodes: Array<TreeNode<F, T>>;
    /** How deep they lie */
    depth?: number;
    /** Draws one of the things in them */
    row: (entry: T, depth: number) => ReactNode;
    /** Opens the menu of a folder at a point */
    onMenu: (folder: F, at: MenuAt) => void;
    /** Dragging in the section, of which only the folders are picked up here */
    drag: SectionDrag<never>;
};

/**
 * Folders in a section of the Explorer with everything that lies in them, folders before things. The
 * Archive stays where it is and has no menu.
 *
 * @returns the rows
 */
export function FiledRows<F extends FiledFolder, T>({ nodes, depth = 0, row, onMenu, drag }: FiledRowsProps<F, T>) {
    const [tg] = useTranslation();
    const { isOpen, toggle } = useExplorer();
    return nodes.map(({ folder, children, entries, allEntries }) => {
        const { uuid, name, kind, parent = null } = folder;
        const archive = kind === "Archive";
        return (
            <ExplorerFolder
                key={uuid}
                id={uuid}
                label={archive ? tg("label.folder-archive") : name}
                icon={archive ? ArchiveBoxIcon : FolderIcon}
                count={allEntries.length}
                depth={depth}
                open={isOpen(uuid)}
                onToggle={() => toggle(uuid)}
                onMenu={archive ? undefined : (at) => onMenu(folder, at)}
                drag={archive ? undefined : drag.source({ kind: "folder", uuid, from: parent }, name)}
                dragged={drag.isDragged(uuid)}
                over={drag.isOver(uuid)}
            >
                <FiledRows nodes={children} depth={depth + 1} row={row} onMenu={onMenu} drag={drag} />
                {entries.map((entry) => row(entry, depth + 1))}
            </ExplorerFolder>
        );
    });
}

/**
 * What the keys do with a folder of a section. The Archive and a group that is no folder only open.
 *
 * @param id the folder, as its row is marked
 * @param folders the folders of the section
 * @param dialogs the dialogs about them
 * @param toggle folds it shut, or opens it
 *
 * @returns what the keys do
 */
export function folderActions<F extends FiledFolder>(
    id: string,
    folders: Array<F>,
    dialogs: FolderDialogs<F>,
    toggle: (key: string) => void,
): RowActions {
    const open = () => toggle(id);
    const folder = folders.find(({ uuid }) => uuid === id);
    if (folder === undefined || folder.kind === "Archive") return { open };
    return { open, edit: () => dialogs.edit(folder), remove: () => dialogs.remove(folder) };
}
