import { useState } from "react";
import { ContextMenu } from "src/components/context-menu";
import type { ContextMenuControl } from "src/components/context-menu";
import { FolderDeleteDialog } from "src/components/folder-delete-dialog";
import { FolderFormDialog } from "src/components/folder-form-dialog";
import type { FolderFormTarget } from "src/components/folder-form-dialog";
import { useFolderMenu } from "src/components/use-folder-menu";
import type { FiledFolder, FolderWrites } from "src/utils/folders";

/** Which of the dialogs about the folders of a section is open, and the ways to open them */
export type FolderDialogs<F extends FiledFolder> = {
    /** Whether any of them is */
    open: boolean;
    /** What the dialog for making or changing a folder is open on, `null` while it is closed */
    form: FolderFormTarget<F> | null;
    /** The folder the reader is asked about before it is deleted, `null` for none */
    deleting: F | null;
    /** Asks for a new folder in another one, `null` for the top */
    create: (parent: string | null) => void;
    /** Opens the name and the place of a folder for changing */
    edit: (folder: F) => void;
    /** Asks before a folder is deleted */
    remove: (folder: F) => void;
    /** Closes what is open */
    close: () => void;
};

/** @returns the dialogs about the folders of a section, all closed at first */
export function useFolderDialogs<F extends FiledFolder>(): FolderDialogs<F> {
    const [form, setForm] = useState<FolderFormTarget<F> | null>(null);
    const [deleting, setDeleting] = useState<F | null>(null);
    return {
        open: form !== null || deleting !== null,
        form,
        deleting,
        create: (parent) => setForm({ folder: null, parent }),
        edit: (folder) => setForm({ folder, parent: folder.parent ?? null }),
        remove: (folder) => setDeleting(folder),
        close: () => {
            setForm(null);
            setDeleting(null);
        },
    };
}

/** The properties for {@link FolderMenus} */
export type FolderMenusProps<F extends FiledFolder> = {
    /** Every folder of the section */
    folders: Array<F>;
    /** Writes them */
    writes: FolderWrites;
    /** The menu of a folder */
    menu: ContextMenuControl<F>;
    /** The dialogs, which the keys and the heading open as well */
    dialogs: FolderDialogs<F>;
    /** Says what deleting the folder of this name does */
    describeDelete: (name: string) => string;
    /** Called after a folder changed or went */
    onChanged: () => Promise<void>;
};

/**
 * The menu of the folders in a section of the Explorer, with the dialogs it opens
 *
 * @returns the menu and dialogs
 */
export function FolderMenus<F extends FiledFolder>({
    folders,
    writes,
    menu,
    dialogs,
    describeDelete,
    onChanged,
}: FolderMenusProps<F>) {
    const sections = useFolderMenu<F>({
        onCreate: ({ uuid }) => dialogs.create(uuid),
        onEdit: dialogs.edit,
        onDelete: dialogs.remove,
    });
    return (
        <>
            <ContextMenu
                title={menu.open?.item.name}
                at={menu.open?.at ?? null}
                sections={menu.open === null ? [] : sections(menu.open.item)}
                onClose={menu.close}
            />
            <FolderFormDialog
                target={dialogs.form}
                folders={folders}
                writes={writes}
                onClose={dialogs.close}
                onSaved={onChanged}
            />
            <FolderDeleteDialog
                folder={dialogs.deleting}
                writes={writes}
                describe={describeDelete}
                onClose={dialogs.close}
                onDeleted={onChanged}
            />
        </>
    );
}
