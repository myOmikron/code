import { ArrowTopRightOnSquareIcon, PencilSquareIcon, ShareIcon, TrashIcon } from "@heroicons/react/20/solid";
import { useQueryClient } from "@tanstack/react-query";
import { notify } from "components";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Api } from "src/api/api";
import type { CollectionFolderResponse, CollectionOverviewResponse } from "src/api/generated";
import { CollectionDialog } from "src/components/collection-dialog";
import { ContextMenu } from "src/components/context-menu";
import type { ContextMenuControl, ContextMenuSection } from "src/components/context-menu";
import { useMoveToFolder } from "src/components/use-folder-menu";
import { CollectionDialogs } from "src/components/workspace/collection/collection-dialogs";
import type { CollectionDialogKind } from "src/components/workspace/collection/collection-dialogs";
import { FolderMenus, useFolderDialogs } from "src/components/workspace/explorer/folder-menus";
import type { FolderDialogs } from "src/components/workspace/explorer/folder-menus";
import { useOpenPlace } from "src/context/workspace-context";
import { COLLECTIONS_KEY } from "src/workspace/collection/collection-key";
import { collectionPlace } from "src/workspace/collection/collection-place";
import { outdateCollectionFolders, outdateCollectionHead } from "src/workspace/outdated";

/** Which of the dialogs of the section is open, and the ways to open them */
export type CollectionSectionDialogs = {
    /** Whether any of them is */
    open: boolean;
    /** The one on screen, `create` for a collection that does not exist yet, `null` for none */
    dialog: "create" | CollectionDialogKind | null;
    /** The collection it is about, which stays known while the dialog closes */
    subject: string | null;
    /** Opens one about a collection */
    ask: (dialog: CollectionDialogKind, collection: string) => void;
    /** Opens the one for a new collection */
    create: () => void;
    /** Closes the one about a collection */
    close: () => void;
    /** Those about a folder */
    folders: FolderDialogs<CollectionFolderResponse>;
};

/** @returns the dialogs of the collection section, all closed at first */
export function useCollectionSectionDialogs(): CollectionSectionDialogs {
    const [dialog, setDialog] = useState<CollectionSectionDialogs["dialog"]>(null);
    const [subject, setSubject] = useState<string | null>(null);
    const folders = useFolderDialogs<CollectionFolderResponse>();
    return {
        open: dialog !== null || folders.open,
        dialog,
        subject,
        ask: (next, collection) => {
            setSubject(collection);
            setDialog(next);
        },
        create: () => setDialog("create"),
        close: () => setDialog(null),
        folders,
    };
}

/** The properties for {@link CollectionMenus} */
export type CollectionMenusProps = {
    /** Every collection of the section */
    collections: Array<CollectionOverviewResponse>;
    /** The reader's folders */
    folders: Array<CollectionFolderResponse>;
    /** The menu of a collection */
    menu: ContextMenuControl<CollectionOverviewResponse>;
    /** The menu of a folder */
    folderMenu: ContextMenuControl<CollectionFolderResponse>;
    /** The dialogs, which the keys open as well */
    dialogs: CollectionSectionDialogs;
};

/**
 * The menus of the collections and folders in the Explorer, with every dialog of the section
 *
 * @returns the menus and dialogs
 */
export function CollectionMenus({ collections, folders, menu, folderMenu, dialogs }: CollectionMenusProps) {
    const [t] = useTranslation("collection");
    const [tg] = useTranslation();
    const client = useQueryClient();
    const openPlace = useOpenPlace();
    const { dialog, subject, ask, close } = dialogs;

    const moveSection = useMoveToFolder(folders);
    const move = async (uuid: string, into: string | null) => {
        await Api.collections.setFolder(uuid, into);
        notify.success(t("toast.collection-moved"));
        await outdateCollectionHead(client, uuid);
    };
    const sectionsFor = ({
        collection: { uuid, name, folder = null },
    }: CollectionOverviewResponse): Array<ContextMenuSection> => [
        {
            key: "collection",
            items: [
                {
                    key: "open",
                    label: t("button.open-collection"),
                    icon: <ArrowTopRightOnSquareIcon />,
                    onSelect: () => openPlace(collectionPlace(uuid), { info: { name } }),
                },
                {
                    key: "share",
                    label: tg("button.share-ellipsis"),
                    icon: <ShareIcon />,
                    onSelect: () => ask("share", uuid),
                },
                {
                    key: "edit",
                    label: t("button.edit-collection"),
                    icon: <PencilSquareIcon />,
                    onSelect: () => ask("edit", uuid),
                },
            ],
        },
        moveSection(folder, (into) => void move(uuid, into)),
        {
            key: "end",
            items: [
                {
                    key: "delete",
                    label: t("button.delete-collection"),
                    icon: <TrashIcon />,
                    tone: "danger",
                    onSelect: () => ask("delete", uuid),
                },
            ],
        },
    ];

    return (
        <>
            <ContextMenu
                title={menu.open?.item.collection.name}
                at={menu.open?.at ?? null}
                sections={menu.open === null ? [] : sectionsFor(menu.open.item)}
                onClose={menu.close}
            />
            <FolderMenus
                folders={folders}
                writes={Api.collectionFolders}
                menu={folderMenu}
                dialogs={dialogs.folders}
                describeDelete={(name) => t("description.delete-folder", { name })}
                onChanged={() => outdateCollectionFolders(client)}
            />
            <CollectionDialog
                open={dialog === "create"}
                collection={null}
                folders={folders}
                onClose={close}
                onSaved={(created) => {
                    close();
                    notify.success(t("toast.collection-created"));
                    void client.invalidateQueries({ queryKey: COLLECTIONS_KEY });
                    if (created === null) return;
                    openPlace(collectionPlace(created.uuid), { info: { name: created.name } });
                }}
            />
            <CollectionDialogs
                collection={collections.find(({ collection }) => collection.uuid === subject)?.collection ?? null}
                dialog={dialog === "create" ? null : dialog}
                onChangeDialog={close}
            />
        </>
    );
}
