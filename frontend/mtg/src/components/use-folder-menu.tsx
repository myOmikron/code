import {
    ArchiveBoxIcon,
    FolderIcon,
    FolderMinusIcon,
    FolderPlusIcon,
    PencilSquareIcon,
    TrashIcon,
} from "@heroicons/react/20/solid";
import { useTranslation } from "react-i18next";
import type { ContextMenuSection } from "src/components/context-menu";
import { folderOptions } from "src/utils/folders";
import type { FiledFolder } from "src/utils/folders";

/** What the menu of a folder does */
export type FolderMenuActions<F extends FiledFolder> = {
    /** Asks for a new folder in this one */
    onCreate: (folder: F) => void;
    /** Opens its name and its place for changing */
    onEdit: (folder: F) => void;
    /** Asks before the folder is deleted */
    onDelete: (folder: F) => void;
};

/**
 * What one folder can be told from its menu
 *
 * @param actions what the lines do
 *
 * @returns gives the lines for a folder
 */
export function useFolderMenu<F extends FiledFolder>(
    actions: FolderMenuActions<F>,
): (folder: F) => Array<ContextMenuSection> {
    const [tg] = useTranslation();
    return (folder) => [
        {
            key: "folder",
            items: [
                {
                    key: "create",
                    label: tg("button.create-subfolder"),
                    icon: <FolderPlusIcon />,
                    onSelect: () => actions.onCreate(folder),
                },
                {
                    key: "edit",
                    label: tg("button.edit-folder"),
                    icon: <PencilSquareIcon />,
                    onSelect: () => actions.onEdit(folder),
                },
            ],
        },
        {
            key: "delete",
            items: [
                {
                    key: "delete",
                    label: tg("button.delete-folder"),
                    icon: <TrashIcon />,
                    tone: "danger",
                    onSelect: () => actions.onDelete(folder),
                },
            ],
        },
    ];
}

/**
 * The part of a menu that files something in another folder
 *
 * @param folders the folders of its kind
 *
 * @returns gives the lines for one thing, by the folder it lies in and what moves it
 */
export function useMoveToFolder(
    folders: Array<FiledFolder>,
): (from: string | null, onMove: (into: string | null) => void) => ContextMenuSection {
    const [tg] = useTranslation();
    return (from, onMove) => ({
        key: "folder",
        heading: tg("label.move-to-folder"),
        items: [
            ...folderOptions(folders, tg("label.folder-archive"))
                .filter(({ folder }) => folder.uuid !== from)
                .map(({ folder, label }) => ({
                    key: folder.uuid,
                    label,
                    icon: folder.kind === "Archive" ? <ArchiveBoxIcon /> : <FolderIcon />,
                    onSelect: () => onMove(folder.uuid),
                })),
            ...(from === null
                ? []
                : [
                      {
                          key: "none",
                          label: tg("label.folder-none"),
                          icon: <FolderMinusIcon />,
                          onSelect: () => onMove(null),
                      },
                  ]),
        ],
    });
}
