import { useQueryClient } from "@tanstack/react-query";
import { notify } from "components";
import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import { Api } from "src/api/api";
import type { Dragged } from "src/utils/folders";
import { refreshWorkspace } from "src/workspace/queries";

/** Puts a thing of one kind or one of its folders into a folder, `null` for none */
export type MoveIntoFolder<Thing extends string> = (
    item: Pick<Dragged<Thing>, "kind" | "uuid">,
    into: string | null,
) => Promise<void>;

/** @returns moves a deck or a Deck folder and says so in a toast */
export function useMoveIntoFolder(): MoveIntoFolder<"deck"> {
    const [t] = useTranslation("deck");
    const [tg] = useTranslation();
    const client = useQueryClient();
    return useCallback(
        async ({ kind, uuid }, into) => {
            if (kind === "folder") await Api.folders.setParent(uuid, into);
            else await Api.decks.setFolder(uuid, into);
            notify.success(kind === "folder" ? tg("toast.folder-moved") : t("toast.deck-moved"));
            await refreshWorkspace(client);
        },
        [client, t],
    );
}
