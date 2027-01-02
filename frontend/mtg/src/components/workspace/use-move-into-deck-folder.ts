import { useQueryClient } from "@tanstack/react-query";
import { notify } from "components";
import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import { Api } from "src/api/api";
import type { MoveIntoFolder } from "src/utils/folders";
import { refreshWorkspace } from "src/workspace/queries";

/** @returns moves a deck or a Deck folder and says so in a toast */
export function useMoveIntoDeckFolder(): MoveIntoFolder<"deck"> {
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
