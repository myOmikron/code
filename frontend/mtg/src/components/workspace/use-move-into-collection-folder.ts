import { useQueryClient } from "@tanstack/react-query";
import { notify } from "components";
import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import { Api } from "src/api/api";
import type { MoveIntoFolder } from "src/components/workspace/use-move-into-folder";
import { outdateCollectionFolders, outdateCollectionHead } from "src/workspace/outdated";

/** @returns moves a collection or a Collection folder and says so in a toast */
export function useMoveIntoCollectionFolder(): MoveIntoFolder<"collection"> {
    const [t] = useTranslation("collection");
    const [tg] = useTranslation();
    const client = useQueryClient();
    return useCallback(
        async ({ kind, uuid }, into) => {
            if (kind === "folder") {
                await Api.collectionFolders.setParent(uuid, into);
                notify.success(tg("toast.folder-moved"));
                await outdateCollectionFolders(client);
            } else {
                await Api.collections.setFolder(uuid, into);
                notify.success(t("toast.collection-moved"));
                await outdateCollectionHead(client, uuid);
            }
        },
        [client, t],
    );
}
