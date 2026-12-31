import { useQueryClient } from "@tanstack/react-query";
import { notify } from "components";
import { useTranslation } from "react-i18next";
import type { DeckFolderResponse, FormatRulesResponse } from "src/api/generated";
import { DeckDeleteDialog } from "src/components/deck-delete-dialog";
import { DeckDialog } from "src/components/deck-dialog";
import { DeckDissolveDialog } from "src/components/deck-dissolve-dialog";
import { DeckLeaveDialog } from "src/components/deck-leave-dialog";
import { ExportDeckDialog } from "src/components/export-deck-dialog";
import type { ExportDeckDialogProps } from "src/components/export-deck-dialog";
import { ImportDeckDialog } from "src/components/import-deck-dialog";
import { ShareDialog } from "src/components/share-dialog";
import type { ReadyDeck } from "src/components/workspace/deck/use-open-deck";
import { useWorkspace } from "src/context/workspace-context";
import { outdateCollections, outdateDeckLists } from "src/workspace/outdated";
import type { SubjectRef } from "src/workspace/subjects";

/** The dialogs that act on a deck as a whole */
export type DeckHeadDialog = "import" | "export" | "share" | "edit" | "dissolve" | "delete" | "leave";

/** The properties for {@link DeckHeadDialogs} */
export type DeckHeadDialogsProps = {
    /** The deck */
    open: ReadyDeck;
    /** The formats a deck can have */
    formats: Array<FormatRulesResponse>;
    /** The reader's folders */
    folders: Array<DeckFolderResponse>;
    /** The dialog on screen, `null` for none */
    dialog: DeckHeadDialog | null;
    /** Opens another one, `null` closes it */
    onChangeDialog: (dialog: DeckHeadDialog | null) => void;
    /** Reads the deck again after a dialog wrote to it */
    onChanged: () => Promise<void>;
};

/**
 * How a deck is named to the export
 *
 * @param ref the deck
 *
 * @returns its source by the way the reader reached it
 */
function exportSource(ref: SubjectRef): ExportDeckDialogProps["source"] {
    if (ref.area === "public") return { publicDeck: ref.id };
    return ref.area === "shared" ? { token: ref.id } : { deckUuid: ref.id };
}

/**
 * The dialogs of a deck's head: they are the Classic ones and close over the shared deck state
 *
 * @returns the dialogs
 */
export function DeckHeadDialogs({ open, formats, folders, dialog, onChangeDialog, onChanged }: DeckHeadDialogsProps) {
    const [t] = useTranslation("deck");
    const { store } = useWorkspace();
    const client = useQueryClient();
    const { ref, member } = open;
    const close = () => onChangeDialog(null);
    const named = (which: DeckHeadDialog) => (dialog === which ? { uuid: ref.id, name: open.deck.name } : null);
    const drop = () => {
        store.dropSubjects([ref], true);
        void outdateDeckLists(client);
    };

    return (
        <>
            <ExportDeckDialog open={dialog === "export"} source={exportSource(ref)} onClose={close} />
            {member !== null && (
                <>
                    <ShareDialog
                        subject={
                            dialog === "share"
                                ? {
                                      kind: "decks",
                                      uuid: ref.id,
                                      visibility: member.visibility,
                                      shareToken: open.rights.edit ? (member.share_token ?? null) : null,
                                      owner: open.rights.owner,
                                  }
                                : null
                        }
                        linkDescription={t("description.share-link")}
                        onClose={() => {
                            close();
                            void onChanged();
                        }}
                        onChanged={onChanged}
                        onLeave={() => onChangeDialog("leave")}
                    />
                    <DeckLeaveDialog deck={named("leave")} onClose={close} onLeft={drop} />
                </>
            )}
            {open.edit !== null && (
                <>
                    <ImportDeckDialog
                        open={dialog === "import"}
                        deckUuid={ref.id}
                        onClose={close}
                        onImported={onChanged}
                    />
                    <DeckDialog
                        open={dialog === "edit"}
                        deck={member}
                        formats={formats}
                        folders={folders}
                        onClose={close}
                        onSaved={() => {
                            close();
                            notify.success(t("toast.deck-updated"));
                            void onChanged();
                        }}
                    />
                </>
            )}
            {open.own !== null && (
                <>
                    <DeckDissolveDialog deck={named("dissolve")} onClose={close} onDissolved={onChanged} />
                    <DeckDeleteDialog
                        deck={named("delete")}
                        onClose={close}
                        onReturned={() => void outdateCollections(client)}
                        onDeleted={drop}
                    />
                </>
            )}
        </>
    );
}
