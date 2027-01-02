import { useState } from "react";
import { useFolderDialogs } from "src/components/workspace/explorer/folder-menus";
import type { FolderDialogs } from "src/components/workspace/explorer/folder-menus";
import type { FiledFolder } from "src/utils/folders";

/** Which dialog about the things of a section is open, and the ways to open and close it */
export type SubjectDialog<Kind extends string> = {
    /** The one on screen, `null` for none */
    dialog: Kind | null;
    /** The thing it is about, which stays known while the dialog closes; `null` for one that does not exist yet */
    subject: string | null;
    /** Opens one, for something that exists with its id */
    ask: (dialog: Kind, subject?: string) => void;
    /** Closes it */
    close: () => void;
};

/** @returns the dialogs about the things of a section, all closed at first */
export function useSubjectDialog<Kind extends string>(): SubjectDialog<Kind> {
    const [dialog, setDialog] = useState<Kind | null>(null);
    const [subject, setSubject] = useState<string | null>(null);
    return {
        dialog,
        subject,
        ask: (next, about) => {
            setSubject(about ?? null);
            setDialog(next);
        },
        close: () => setDialog(null),
    };
}

/** The dialogs of a section whose things are filed in folders */
export type SectionDialogs<Kind extends string, F extends FiledFolder> = SubjectDialog<Kind> & {
    /** Whether any of them is open, those about a folder included */
    open: boolean;
    /** Those about a folder */
    folders: FolderDialogs<F>;
};

/** @returns the dialogs about the things and folders of a section, all closed at first */
export function useSectionDialogs<Kind extends string, F extends FiledFolder>(): SectionDialogs<Kind, F> {
    const things = useSubjectDialog<Kind>();
    const folders = useFolderDialogs<F>();
    return { ...things, open: things.dialog !== null || folders.open, folders };
}
