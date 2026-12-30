import {
    Button,
    Dialog,
    DialogActions,
    DialogBody,
    DialogTitle,
    Field,
    FieldGroup,
    Input,
    Label,
    Listbox,
    ListboxLabel,
    ListboxOption,
    RequiredLabel,
    notify,
} from "components";
import { FolderIcon, RectangleStackIcon } from "@heroicons/react/20/solid";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Api } from "src/api/api";
import type { DeckFolderResponse } from "src/api/generated";
import { PrimaryButton } from "src/components/primary-button";
import { parentOptions } from "src/utils/deck-folders";

/** What the field holds for a folder at the top */
const TOP = "";

/** What the dialog is open on */
export type DeckFolderFormTarget = {
    /** The folder to change, `null` to make a new one */
    folder: DeckFolderResponse | null;
    /** The folder it lies in to begin with, `null` for the top */
    parent: string | null;
};

/**
 * The properties for {@link DeckFolderFormDialog}
 */
export type DeckFolderFormDialogProps = {
    /** What to make or change, `null` to keep the dialog closed */
    target: DeckFolderFormTarget | null;
    /** Every folder the account keeps */
    folders: Array<DeckFolderResponse>;
    /** Called when the dialog should close */
    onClose: () => void;
    /** Called after the folder was saved */
    onSaved: () => void | Promise<void>;
};

/**
 * Making a folder, or changing what it is called and where it lies.
 *
 * @returns the dialog
 */
export function DeckFolderFormDialog({ target, folders, onClose, onSaved }: DeckFolderFormDialogProps) {
    const [t] = useTranslation("deck");
    const [tg] = useTranslation();
    const [name, setName] = useState("");
    const [parent, setParent] = useState(TOP);
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        if (target === null) return;
        setName(target.folder?.name ?? "");
        setParent(target.parent ?? TOP);
    }, [target]);

    const folder = target?.folder ?? null;
    const wanted = name.trim();

    /**
     * Writes what changed and closes the dialog
     */
    async function save() {
        if (wanted === "" || busy) return;
        const into = parent === TOP ? null : parent;
        setBusy(true);
        try {
            if (folder === null) {
                await Api.folders.create(wanted, into);
                notify.success(t("toast.folder-created"));
            } else {
                if (wanted !== folder.name) await Api.folders.rename(folder.uuid, wanted);
                if (into !== (folder.parent ?? null)) await Api.folders.setParent(folder.uuid, into);
                notify.success(t("toast.folder-updated"));
            }
            onClose();
            await onSaved();
        } finally {
            setBusy(false);
        }
    }

    return (
        <Dialog open={target !== null} onClose={onClose} size={"lg"}>
            <DialogTitle>{folder === null ? t("heading.create-folder") : t("heading.edit-folder")}</DialogTitle>
            <DialogBody>
                <FieldGroup>
                    <Field>
                        <RequiredLabel>{t("label.folder-name")}</RequiredLabel>
                        <Input
                            autoFocus={true}
                            required={true}
                            maxLength={64}
                            value={name}
                            onChange={(event) => setName(event.target.value)}
                            onKeyDown={(event) => {
                                if (event.key !== "Enter") return;
                                event.preventDefault();
                                void save();
                            }}
                        />
                    </Field>
                    <Field>
                        <Label>{t("label.folder-parent")}</Label>
                        <Listbox value={parent} onChange={setParent}>
                            <ListboxOption value={TOP}>
                                <RectangleStackIcon />
                                <ListboxLabel>{t("label.folder-top")}</ListboxLabel>
                            </ListboxOption>
                            {parentOptions(folders, folder).map((option) => (
                                <ListboxOption key={option.folder.uuid} value={option.folder.uuid}>
                                    <FolderIcon />
                                    <ListboxLabel>{option.label}</ListboxLabel>
                                </ListboxOption>
                            ))}
                        </Listbox>
                    </Field>
                </FieldGroup>
            </DialogBody>
            <DialogActions>
                <Button plain={true} onClick={onClose}>
                    {tg("button.cancel")}
                </Button>
                <PrimaryButton disabled={wanted === "" || busy} onClick={() => void save()}>
                    {folder === null ? t("button.create-folder") : t("button.save-folder")}
                </PrimaryButton>
            </DialogActions>
        </Dialog>
    );
}
