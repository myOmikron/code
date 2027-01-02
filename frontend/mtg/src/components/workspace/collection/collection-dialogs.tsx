import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Alert, AlertActions, AlertDescription, AlertTitle, Button, notify } from "components";
import { useTranslation } from "react-i18next";
import { Api } from "src/api/api";
import type { CollectionResponse } from "src/api/generated";
import { CollectionDialog } from "src/components/collection-dialog";
import { ShareDialog } from "src/components/share-dialog";
import { useWorkspace } from "src/context/workspace-context";
import { COLLECTIONS_KEY } from "src/workspace/collection/collection-key";
import { collectionFoldersQuery } from "src/workspace/collection/collection-queries";
import { outdateCollectionHead } from "src/workspace/outdated";

/** What can be done with a collection as a whole */
export type CollectionDialogKind = "edit" | "share" | "delete";

/** The properties for {@link CollectionDialogs} */
export type CollectionDialogsProps = {
    /** The collection, `null` while no dialog is open */
    collection: CollectionResponse | null;
    /** The dialog on screen, `null` for none */
    dialog: CollectionDialogKind | null;
    /** Opens another dialog, `null` closes it */
    onChangeDialog: (dialog: CollectionDialogKind | null) => void;
};

/**
 * The dialogs that change a collection as a whole. They are the Classic ones, and every Tab reads
 * the collection again afterwards.
 *
 * @returns the dialogs
 */
export function CollectionDialogs({ collection, dialog, onChangeDialog }: CollectionDialogsProps) {
    const [t] = useTranslation("collection");
    const [tg] = useTranslation();
    const { store, collections } = useWorkspace();
    const client = useQueryClient();
    const folders = useQuery(collectionFoldersQuery).data;
    const close = () => onChangeDialog(null);

    const refresh = async () => {
        if (collection !== null) await outdateCollectionHead(client, collection.uuid);
    };
    const remove = async ({ uuid }: CollectionResponse) => {
        close();
        if (!(await collections.of(uuid).write(() => Api.collections.delete(uuid)))) return;
        store.dropSubjects([{ kind: "collection", area: "own", id: uuid }], true);
        notify.success(t("toast.collection-deleted"));
        await client.invalidateQueries({ queryKey: COLLECTIONS_KEY });
    };

    return (
        <>
            <CollectionDialog
                open={dialog === "edit" && collection !== null}
                collection={collection}
                folders={folders}
                onClose={close}
                onSaved={() => {
                    close();
                    notify.success(t("toast.collection-updated"));
                    void refresh();
                }}
            />
            <ShareDialog
                subject={
                    dialog === "share" && collection !== null
                        ? {
                              kind: "collections",
                              uuid: collection.uuid,
                              visibility: collection.visibility,
                              shareToken: collection.share_token ?? null,
                              owner: true,
                          }
                        : null
                }
                linkDescription={t("description.share-link")}
                onClose={close}
                onChanged={refresh}
            />
            <Alert open={dialog === "delete" && collection !== null} onClose={close}>
                <AlertTitle>{t("heading.delete-collection")}</AlertTitle>
                <AlertDescription>
                    {t("description.delete-collection", { name: collection?.name ?? "" })}
                </AlertDescription>
                <AlertActions>
                    <Button plain={true} onClick={close}>
                        {tg("button.cancel")}
                    </Button>
                    <Button color={"red"} onClick={() => collection !== null && void remove(collection)}>
                        {t("button.delete-collection")}
                    </Button>
                </AlertActions>
            </Alert>
        </>
    );
}
