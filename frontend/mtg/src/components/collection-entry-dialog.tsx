import { Button, notify } from "components";
import { useTranslation } from "react-i18next";
import { Api } from "src/api/api";
import type { UUID } from "src/api/api";
import type { CollectionEntryResponse } from "src/api/generated";
import { CardDetailDialog } from "src/components/card-detail-dialog";
import { CollectionEntryForm } from "src/components/collection-entry-form";
import type { CardmarketCard } from "src/utils/cardmarket";
import type { EntryEdit } from "src/utils/use-entry-mutations";
import type { Printing } from "src/utils/scryfall";

/**
 * The properties for {@link CollectionEntryDialog}
 */
export type CollectionEntryDialogProps = {
    /** The stack being looked at, or `null` to keep the dialog closed */
    entry: CollectionEntryResponse | null;
    /** The card the stack holds, as far as it has been resolved */
    printing: Printing | null;
    /**
     * The same card as the listing carried it, for the Cardmarket link.
     *
     * The listing knows the product path and the printing's language, which
     * Scryfall's card object does not carry.
     */
    card?: CardmarketCard | null;
    /** The collection the stack is filed in */
    collectionUuid: UUID;
    /**
     * A stack of the same printing, condition and finish, if there is one.
     *
     * Offering to combine them only makes sense when there is something to
     * combine with, and the page is the only place that knows.
     */
    mergeableWith?: CollectionEntryResponse | null;
    /** Records an edit against the optimistic store */
    onEdit: (edit: EntryEdit) => void;
    /**
     * Writes everything edited but not sent yet.
     *
     * Splitting and merging are decided server-side, from the stacks as the
     * server has them. Anything still held locally has to land first — a merge
     * deletes a row, and an edit arriving afterwards would be addressed to a
     * stack that no longer exists.
     */
    flushEdits: () => Promise<void>;
    /** Called after a split or merge, which change which stacks exist */
    onStructureChanged: () => Promise<void> | void;
    /** Called when the dialog should close */
    onClose: () => void;
};

/**
 * One stack, editable: how many, in what shape, what it cost and when it arrived.
 *
 * Condition, finish and count are written optimistically through `onEdit` —
 * they are the fields people flip back and forth, and waiting on a round trip
 * for each makes that miserable. Splitting and merging go straight to the
 * server instead: they change *which* stacks exist, which the list cannot
 * predict, so the loader has to run again either way.
 *
 * @returns the dialog
 */
export function CollectionEntryDialog({
    entry,
    printing,
    card = null,
    collectionUuid,
    mergeableWith = null,
    onEdit,
    flushEdits,
    onStructureChanged,
    onClose,
}: CollectionEntryDialogProps) {
    const [t] = useTranslation("collection");
    const [tg] = useTranslation();

    if (entry === null) return <CardDetailDialog printing={null} onClose={onClose} />;

    const stack = entry;

    /**
     * Moves copies out of the stack into a new one
     *
     * @param quantity how many
     */
    async function split(quantity: number) {
        await flushEdits();
        await Api.collections.entries.split(collectionUuid, stack.uuid, { quantity });
        notify.success(t("toast.entry-split"));
        await onStructureChanged();
        onClose();
    }

    /**
     * Folds the stack together with the identical one next to it
     *
     * @param twin the other stack
     */
    async function merge(twin: CollectionEntryResponse) {
        await flushEdits();
        await Api.collections.entries.merge(collectionUuid, [stack.uuid, twin.uuid]);
        notify.success(t("toast.entries-merged"));
        await onStructureChanged();
        onClose();
    }

    return (
        <CardDetailDialog
            printing={printing}
            market={card}
            finish={stack.finish}
            onClose={onClose}
            actions={
                <Button plain onClick={onClose}>
                    {tg("button.close")}
                </Button>
            }
        >
            <CollectionEntryForm
                entry={stack}
                printing={printing}
                twin={mergeableWith}
                onEdit={onEdit}
                onSplit={split}
                onMerge={merge}
            />
        </CardDetailDialog>
    );
}
