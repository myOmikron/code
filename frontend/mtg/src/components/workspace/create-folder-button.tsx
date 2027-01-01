import { FolderPlusIcon } from "@heroicons/react/20/solid";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "components";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { DeckFolderResponse } from "src/api/generated";
import { DeckFolderFormDialog } from "src/components/deck-folder-form-dialog";
import type { DeckFolderFormTarget } from "src/components/deck-folder-form-dialog";
import { refreshWorkspace } from "src/workspace/queries";

/** The properties for {@link CreateFolderButton} */
export type CreateFolderButtonProps = {
    /** The folders the new one can lie in */
    folders: Array<DeckFolderResponse>;
};

/**
 * Asks for a new folder for decks
 *
 * @returns the button and its dialog
 */
export function CreateFolderButton({ folders }: CreateFolderButtonProps) {
    const [t] = useTranslation("deck");
    const client = useQueryClient();
    const [target, setTarget] = useState<DeckFolderFormTarget | null>(null);
    return (
        <>
            <Button
                outline={true}
                onClick={() => setTarget({ folder: null, parent: null })}
                aria-label={t("button.create-folder")}
                title={t("button.create-folder")}
                className={"shrink-0"}
            >
                <FolderPlusIcon />
            </Button>
            <DeckFolderFormDialog
                target={target}
                folders={folders}
                onClose={() => setTarget(null)}
                onSaved={() => refreshWorkspace(client)}
            />
        </>
    );
}
