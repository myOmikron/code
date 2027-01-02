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
import { PrimaryButton } from "src/components/primary-button";
import { parentOptions } from "src/utils/folders";
import type { FiledFolder, FolderWrites } from "src/utils/folders";

/** What the field holds for a folder at the top */
const TOP = "";

/** What the dialog is open on */
export type FolderFormTarget<F extends FiledFolder> = {
    /** The folder to change, `null` to make a new one */
    folder: F | null;
    /** The folder it lies in to begin with, `null` for the top */
    parent: string | null;
};

/**
 * The properties for {@link FolderFormDialog}
 */
export type FolderFormDialogProps<F extends FiledFolder> = {
    /** What to make or change, `null` to keep the dialog closed */
    target: FolderFormTarget<F> | null;
    /** Every folder of its kind */
    folders: Array<F>;
    /** Writes them */
    writes: FolderWrites;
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
export function FolderFormDialog<F extends FiledFolder>({
    target,
    folders,
    writes,
    onClose,
    onSaved,
}: FolderFormDialogProps<F>) {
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
                await writes.create(wanted, into);
                notify.success(tg("toast.folder-created"));
            } else {
                if (wanted !== folder.name) await writes.rename(folder.uuid, wanted);
                if (into !== (folder.parent ?? null)) await writes.setParent(folder.uuid, into);
                notify.success(tg("toast.folder-updated"));
            }
            onClose();
            await onSaved();
        } finally {
            setBusy(false);
        }
    }

    return (
        <Dialog open={target !== null} onClose={onClose} size={"lg"}>
            <DialogTitle>{folder === null ? tg("heading.create-folder") : tg("heading.edit-folder")}</DialogTitle>
            <DialogBody>
                <FieldGroup>
                    <Field>
                        <RequiredLabel>{tg("label.folder-name")}</RequiredLabel>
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
                        <Label>{tg("label.folder-parent")}</Label>
                        <Listbox value={parent} onChange={setParent}>
                            <ListboxOption value={TOP}>
                                <RectangleStackIcon />
                                <ListboxLabel>{tg("label.folder-top")}</ListboxLabel>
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
                    {folder === null ? tg("button.create-folder") : tg("button.save-folder")}
                </PrimaryButton>
            </DialogActions>
        </Dialog>
    );
}
