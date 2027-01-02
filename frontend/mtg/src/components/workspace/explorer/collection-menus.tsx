import { ArrowTopRightOnSquareIcon, PencilSquareIcon, ShareIcon, TrashIcon } from "@heroicons/react/20/solid";
import { useQueryClient } from "@tanstack/react-query";
import { notify } from "components";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { CollectionOverviewResponse } from "src/api/generated";
import { CollectionDialog } from "src/components/collection-dialog";
import { ContextMenu } from "src/components/context-menu";
import type { ContextMenuControl, ContextMenuSection } from "src/components/context-menu";
import { CollectionDialogs } from "src/components/workspace/collection/collection-dialogs";
import type { CollectionDialogKind } from "src/components/workspace/collection/collection-dialogs";
import { useOpenPlace } from "src/context/workspace-context";
import { COLLECTIONS_KEY } from "src/workspace/collection/collection-key";
import { collectionPlace } from "src/workspace/collection/collection-place";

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
    /** Closes what is open */
    close: () => void;
};

/** @returns the dialogs of the collection section, all closed at first */
export function useCollectionSectionDialogs(): CollectionSectionDialogs {
    const [dialog, setDialog] = useState<CollectionSectionDialogs["dialog"]>(null);
    const [subject, setSubject] = useState<string | null>(null);
    return {
        open: dialog !== null,
        dialog,
        subject,
        ask: (next, collection) => {
            setSubject(collection);
            setDialog(next);
        },
        create: () => setDialog("create"),
        close: () => setDialog(null),
    };
}

/** The properties for {@link CollectionMenus} */
export type CollectionMenusProps = {
    /** Every collection of the section */
    collections: Array<CollectionOverviewResponse>;
    /** The menu of a collection */
    menu: ContextMenuControl<CollectionOverviewResponse>;
    /** The dialogs, which the keys open as well */
    dialogs: CollectionSectionDialogs;
};

/**
 * The menu of the collections in the Explorer, with every dialog of the section
 *
 * @returns the menu and dialogs
 */
export function CollectionMenus({ collections, menu, dialogs }: CollectionMenusProps) {
    const [t] = useTranslation("collection");
    const [tg] = useTranslation();
    const client = useQueryClient();
    const openPlace = useOpenPlace();
    const { dialog, subject, ask, close } = dialogs;

    const sectionsFor = ({ collection: { uuid, name } }: CollectionOverviewResponse): Array<ContextMenuSection> => [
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
            <CollectionDialog
                open={dialog === "create"}
                collection={null}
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
