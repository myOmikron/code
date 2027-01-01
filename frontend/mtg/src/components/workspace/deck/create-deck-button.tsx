import { PlusIcon } from "@heroicons/react/20/solid";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { notify } from "components";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { DeckFolderResponse } from "src/api/generated";
import { DeckDialog } from "src/components/deck-dialog";
import { PrimaryButton } from "src/components/primary-button";
import { useOpenPlace } from "src/context/workspace-context";
import { deckPlace } from "src/workspace/deck-place";
import { formatsQuery, refreshWorkspace } from "src/workspace/queries";

/** The properties for {@link CreateDeckButton} */
export type CreateDeckButtonProps = {
    /** The folders the deck can be filed in */
    folders: Array<DeckFolderResponse>;
};

/**
 * Asks for a new deck and opens it once it exists. A narrow Tab has only room for the mark.
 *
 * @returns the button and its dialog
 */
export function CreateDeckButton({ folders }: CreateDeckButtonProps) {
    const [t] = useTranslation("deck");
    const client = useQueryClient();
    const openPlace = useOpenPlace();
    const formats = useQuery(formatsQuery).data;
    const [creating, setCreating] = useState(false);

    return (
        <>
            <PrimaryButton
                onClick={() => setCreating(true)}
                disabled={formats === undefined}
                aria-label={t("button.create-deck")}
                title={t("button.create-deck")}
                className={"shrink-0"}
            >
                <PlusIcon />
                <span className={"@max-md:sr-only"}>{t("button.create-deck")}</span>
            </PrimaryButton>
            <DeckDialog
                open={creating}
                deck={null}
                formats={formats ?? []}
                folders={folders}
                onClose={() => setCreating(false)}
                onSaved={(created) => {
                    setCreating(false);
                    notify.success(t("toast.deck-created"));
                    void refreshWorkspace(client);
                    if (created === null) return;
                    const { uuid, name } = created;
                    openPlace(deckPlace(uuid, "Owner"), { info: { name, role: "Owner" } });
                }}
            />
        </>
    );
}
