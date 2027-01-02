import { FolderIcon, FolderMinusIcon } from "@heroicons/react/20/solid";
import { Field, Label, Listbox, ListboxLabel, ListboxOption } from "components";
import { useTranslation } from "react-i18next";
import { UNFILED, folderOptions } from "src/utils/folders";
import type { FiledFolder } from "src/utils/folders";

/** The properties for {@link FolderField} */
export type FolderFieldProps = {
    /** The folders to choose from */
    folders: Array<FiledFolder>;
    /** The chosen one, `null` for none */
    value: string | null;
    /** Called with the one that was picked, `null` for none */
    onChange: (folder: string | null) => void;
};

/**
 * Chooses the folder something lies in, as a field of a form
 *
 * @returns the field
 */
export function FolderField({ folders, value, onChange }: FolderFieldProps) {
    const [tg] = useTranslation();
    return (
        <Field>
            <Label>{tg("label.folder")}</Label>
            <Listbox value={value ?? UNFILED} onChange={(picked) => onChange(picked === UNFILED ? null : picked)}>
                <ListboxOption value={UNFILED}>
                    <FolderMinusIcon />
                    <ListboxLabel>{tg("label.folder-none")}</ListboxLabel>
                </ListboxOption>
                {folderOptions(folders, tg("label.folder-archive")).map(({ folder, label }) => (
                    <ListboxOption key={folder.uuid} value={folder.uuid}>
                        <FolderIcon />
                        <ListboxLabel>{label}</ListboxLabel>
                    </ListboxOption>
                ))}
            </Listbox>
        </Field>
    );
}
