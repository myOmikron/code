import { Alert, AlertActions, AlertDescription, AlertTitle, Button, notify } from "components";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { FiledFolder, FolderWrites } from "src/utils/folders";

/**
 * The properties for {@link FolderDeleteDialog}
 */
export type FolderDeleteDialogProps<F extends FiledFolder> = {
    /** The folder to throw away, `null` to keep the dialog closed */
    folder: F | null;
    /** Writes the folders of its kind */
    writes: FolderWrites;
    /** Says what deleting the folder of this name does */
    describe: (name: string) => string;
    /** Called when the dialog should close */
    onClose: () => void;
    /** Called after the folder was deleted */
    onDeleted: (folder: F) => void | Promise<void>;
};

/**
 * Throwing a folder away; what lies in it moves one level up.
 *
 * @returns the dialog
 */
export function FolderDeleteDialog<F extends FiledFolder>({
    folder,
    writes,
    describe,
    onClose,
    onDeleted,
}: FolderDeleteDialogProps<F>) {
    const [tg] = useTranslation();
    const [busy, setBusy] = useState(false);

    /**
     * Deletes the folder and closes the dialog
     */
    async function remove() {
        if (folder === null) return;
        setBusy(true);
        try {
            await writes.delete(folder.uuid);
            notify.success(tg("toast.folder-deleted"));
            onClose();
            await onDeleted(folder);
        } finally {
            setBusy(false);
        }
    }

    return (
        <Alert open={folder !== null} onClose={onClose}>
            <AlertTitle>{tg("heading.delete-folder")}</AlertTitle>
            <AlertDescription>{describe(folder?.name ?? "")}</AlertDescription>
            <AlertActions>
                <Button plain={true} onClick={onClose}>
                    {tg("button.cancel")}
                </Button>
                <Button color={"red"} disabled={busy} onClick={() => void remove()}>
                    {tg("button.delete-folder")}
                </Button>
            </AlertActions>
        </Alert>
    );
}
