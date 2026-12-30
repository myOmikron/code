import { Alert, AlertActions, AlertDescription, AlertTitle, Button, notify } from "components";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Api } from "src/api/api";
import type { DeckFolderResponse } from "src/api/generated";

/**
 * The properties for {@link DeckFolderDeleteDialog}
 */
export type DeckFolderDeleteDialogProps = {
    /** The folder to throw away, `null` to keep the dialog closed */
    folder: DeckFolderResponse | null;
    /** Called when the dialog should close */
    onClose: () => void;
    /** Called after the folder was deleted */
    onDeleted: (folder: DeckFolderResponse) => void | Promise<void>;
};

/**
 * Throwing a folder away; what lies in it moves one level up.
 *
 * @returns the dialog
 */
export function DeckFolderDeleteDialog({ folder, onClose, onDeleted }: DeckFolderDeleteDialogProps) {
    const [t] = useTranslation("deck");
    const [tg] = useTranslation();
    const [busy, setBusy] = useState(false);

    /**
     * Deletes the folder and closes the dialog
     */
    async function remove() {
        if (folder === null) return;
        setBusy(true);
        try {
            await Api.folders.delete(folder.uuid);
            notify.success(t("toast.folder-deleted"));
            onClose();
            await onDeleted(folder);
        } finally {
            setBusy(false);
        }
    }

    return (
        <Alert open={folder !== null} onClose={onClose}>
            <AlertTitle>{t("heading.delete-folder")}</AlertTitle>
            <AlertDescription>{t("description.delete-folder", { name: folder?.name ?? "" })}</AlertDescription>
            <AlertActions>
                <Button plain={true} onClick={onClose}>
                    {tg("button.cancel")}
                </Button>
                <Button color={"red"} disabled={busy} onClick={() => void remove()}>
                    {t("button.delete-folder")}
                </Button>
            </AlertActions>
        </Alert>
    );
}
