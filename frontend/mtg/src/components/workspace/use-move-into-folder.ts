import { useQueryClient } from "@tanstack/react-query";
import { notify } from "components";
import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import { Api } from "src/api/api";
import type { Dragged } from "src/utils/deck-folders";
import { refreshWorkspace } from "src/workspace/queries";

/** @returns moves a deck or a folder into a folder, `null` for none, and says so in a toast */
export function useMoveIntoFolder(): (item: Pick<Dragged, "kind" | "uuid">, into: string | null) => Promise<void> {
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
