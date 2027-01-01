import {
    ArrowRightStartOnRectangleIcon,
    ArrowTopRightOnSquareIcon,
    PencilSquareIcon,
    ShareIcon,
    TrashIcon,
} from "@heroicons/react/20/solid";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { notify } from "components";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { DeckFolderResponse } from "src/api/generated";
import { ContextMenu } from "src/components/context-menu";
import type { ContextMenuControl, ContextMenuSection } from "src/components/context-menu";
import { DeckDeleteDialog } from "src/components/deck-delete-dialog";
import { DeckDialog } from "src/components/deck-dialog";
import { DeckFolderDeleteDialog } from "src/components/deck-folder-delete-dialog";
import { DeckFolderFormDialog } from "src/components/deck-folder-form-dialog";
import type { DeckFolderFormTarget } from "src/components/deck-folder-form-dialog";
import { DeckLeaveDialog } from "src/components/deck-leave-dialog";
import { ShareDialog } from "src/components/share-dialog";
import { useFolderMenu, useMoveToFolder } from "src/components/use-folder-menu";
import { useMoveIntoFolder } from "src/components/workspace/use-move-into-folder";
import { useOpenPlace, useWorkspace } from "src/context/workspace-context";
import { deckRights } from "src/utils/deck-rights";
import { deckPlace } from "src/workspace/deck-place";
import type { KnownDeck } from "src/workspace/known-decks";
import { outdateCollections } from "src/workspace/outdated";
import { formatsQuery, refreshWorkspace } from "src/workspace/queries";

/** The dialogs a deck's menu opens */
type DeckTreeDialog = "edit" | "share" | "delete" | "leave";

/** The properties for {@link DeckTreeMenus} */
export type DeckTreeMenusProps = {
    /** Every deck of the tree */
    decks: Array<KnownDeck>;
    /** The reader's folders */
    folders: Array<DeckFolderResponse>;
    /** The menu of a deck */
    deckMenu: ContextMenuControl<KnownDeck>;
    /** The menu of a folder */
    folderMenu: ContextMenuControl<DeckFolderResponse>;
};

/**
 * The menus of the decks and folders in the tree, with the dialogs they open
 *
 * @returns the menus and dialogs
 */
export function DeckTreeMenus({ decks, folders, deckMenu, folderMenu }: DeckTreeMenusProps) {
    const [t] = useTranslation("deck");
    const [tg] = useTranslation();
    const client = useQueryClient();
    const openPlace = useOpenPlace();
    const { store } = useWorkspace();
    const formats = useQuery(formatsQuery).data;
    const moveInto = useMoveIntoFolder();
    const [dialog, setDialog] = useState<DeckTreeDialog | null>(null);
    const [subject, setSubject] = useState<string | null>(null);
    const [folderForm, setFolderForm] = useState<DeckFolderFormTarget | null>(null);
    const [deletingFolder, setDeletingFolder] = useState<DeckFolderResponse | null>(null);

    const deck = decks.find(({ uuid }) => uuid === subject) ?? null;
    const named = (which: DeckTreeDialog) =>
        dialog === which && deck !== null ? { uuid: deck.uuid, name: deck.name } : null;
    const close = () => setDialog(null);
    const refresh = () => refreshWorkspace(client);
    const drop = () => {
        if (deck !== null) store.dropSubjects([deckPlace(deck.uuid, deck.role).subject!], true);
        return refresh();
    };
    const ask = (which: DeckTreeDialog, { uuid }: KnownDeck) => {
        setSubject(uuid);
        setDialog(which);
    };

    const moveSection = useMoveToFolder(folders);
    const folderSections = useFolderMenu({
        onCreate: (folder) => setFolderForm({ folder: null, parent: folder.uuid }),
        onEdit: (folder) => setFolderForm({ folder, parent: folder.parent ?? null }),
        onDelete: setDeletingFolder,
    });
    const deckSections = (on: KnownDeck): Array<ContextMenuSection> => {
        const { edit, owner } = deckRights(on.role);
        const { uuid, name, role } = on;
        return [
            {
                key: "deck",
                items: [
                    {
                        key: "open",
                        label: t("button.open-deck"),
                        icon: <ArrowTopRightOnSquareIcon />,
                        onSelect: () => openPlace(deckPlace(uuid, role), { info: { name, role } }),
                    },
                    ...(owner
                        ? [
                              {
                                  key: "share",
                                  label: tg("button.share-ellipsis"),
                                  icon: <ShareIcon />,
                                  onSelect: () => ask("share", on),
                              },
                          ]
                        : []),
                    ...(edit
                        ? [
                              {
                                  key: "edit",
                                  label: t("button.edit-deck"),
                                  icon: <PencilSquareIcon />,
                                  disabled: formats === undefined,
                                  onSelect: () => ask("edit", on),
                              },
                          ]
                        : []),
                ],
            },
            ...(owner
                ? [moveSection(on.overview.deck.folder ?? null, (into) => void moveInto({ kind: "deck", uuid }, into))]
                : []),
            {
                key: "end",
                items: [
                    owner
                        ? {
                              key: "delete",
                              label: t("button.delete-deck"),
                              icon: <TrashIcon />,
                              tone: "danger",
                              onSelect: () => ask("delete", on),
                          }
                        : {
                              key: "leave",
                              label: t("button.leave-deck"),
                              icon: <ArrowRightStartOnRectangleIcon />,
                              tone: "danger",
                              onSelect: () => ask("leave", on),
                          },
                ],
            },
        ];
    };

    return (
        <>
            <ContextMenu
                title={deckMenu.open?.item.name}
                at={deckMenu.open?.at ?? null}
                sections={deckMenu.open === null ? [] : deckSections(deckMenu.open.item)}
                onClose={deckMenu.close}
            />
            <ContextMenu
                title={folderMenu.open?.item.name}
                at={folderMenu.open?.at ?? null}
                sections={folderMenu.open === null ? [] : folderSections(folderMenu.open.item)}
                onClose={folderMenu.close}
            />
            <DeckDialog
                open={dialog === "edit" && deck !== null}
                deck={deck?.overview.deck ?? null}
                formats={formats ?? []}
                folders={folders}
                onClose={close}
                onSaved={() => {
                    close();
                    notify.success(t("toast.deck-updated"));
                    void refresh();
                }}
            />
            <ShareDialog
                subject={
                    dialog === "share" && deck !== null
                        ? {
                              kind: "decks",
                              uuid: deck.uuid,
                              visibility: deck.overview.deck.visibility,
                              shareToken: deck.overview.deck.share_token ?? null,
                              owner: true,
                          }
                        : null
                }
                linkDescription={t("description.share-link")}
                onClose={close}
                onChanged={refresh}
            />
            <DeckDeleteDialog
                deck={named("delete")}
                onClose={close}
                onReturned={() => void outdateCollections(client)}
                onDeleted={drop}
            />
            <DeckLeaveDialog deck={named("leave")} onClose={close} onLeft={drop} />
            <DeckFolderFormDialog
                target={folderForm}
                folders={folders}
                onClose={() => setFolderForm(null)}
                onSaved={refresh}
            />
            <DeckFolderDeleteDialog
                folder={deletingFolder}
                onClose={() => setDeletingFolder(null)}
                onDeleted={refresh}
            />
        </>
    );
}
