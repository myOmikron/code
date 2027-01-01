import {
    ArchiveBoxIcon,
    FolderIcon,
    FolderMinusIcon,
    FolderPlusIcon,
    PencilSquareIcon,
    TrashIcon,
} from "@heroicons/react/20/solid";
import { useTranslation } from "react-i18next";
import type { DeckFolderResponse } from "src/api/generated";
import type { ContextMenuSection } from "src/components/context-menu";
import { folderOptions } from "src/utils/deck-folders";

/** What the menu of a folder does */
export type FolderMenuActions = {
    /** Asks for a new folder in this one */
    onCreate: (folder: DeckFolderResponse) => void;
    /** Opens its name and its place for changing */
    onEdit: (folder: DeckFolderResponse) => void;
    /** Asks before the folder is deleted */
    onDelete: (folder: DeckFolderResponse) => void;
};

/**
 * What one folder can be told from its menu
 *
 * @param actions what the lines do
 *
 * @returns gives the lines for a folder
 */
export function useFolderMenu(actions: FolderMenuActions): (folder: DeckFolderResponse) => Array<ContextMenuSection> {
    const [t] = useTranslation("deck");
    return (folder) => [
        {
            key: "folder",
            items: [
                {
                    key: "create",
                    label: t("button.create-subfolder"),
                    icon: <FolderPlusIcon />,
                    onSelect: () => actions.onCreate(folder),
                },
                {
                    key: "edit",
                    label: t("button.edit-folder"),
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
                    label: t("button.delete-folder"),
                    icon: <TrashIcon />,
                    tone: "danger",
                    onSelect: () => actions.onDelete(folder),
                },
            ],
        },
    ];
}

/**
 * The part of a deck's menu that files the deck in another folder
 *
 * @param folders the account's folders
 *
 * @returns gives the lines for a deck, by the folder it lies in and what moves it
 */
export function useMoveToFolder(
    folders: Array<DeckFolderResponse>,
): (from: string | null, onMove: (into: string | null) => void) => ContextMenuSection {
    const [t] = useTranslation("deck");
    return (from, onMove) => ({
        key: "folder",
        heading: t("label.move-to-folder"),
        items: [
            ...folderOptions(folders, t("label.folder-archive"))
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
                          label: t("label.folder-none"),
                          icon: <FolderMinusIcon />,
                          onSelect: () => onMove(null),
                      },
                  ]),
        ],
    });
}
