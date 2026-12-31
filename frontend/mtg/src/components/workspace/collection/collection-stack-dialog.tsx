import type { ListedEntryResponse } from "src/api/generated";
import { CollectionEntryDialog } from "src/components/collection-entry-dialog";
import type { CollectionActions } from "src/components/workspace/collection/use-collection-actions";
import { useStack } from "src/components/workspace/collection/use-open-collection";
import type { ReadyCollection } from "src/components/workspace/collection/use-open-collection";
import { usePrinting } from "src/components/workspace/use-printing";

/** The properties for {@link CollectionStackDialog} */
export type CollectionStackDialogProps = {
    /** The collection */
    open: ReadyCollection;
    /** The changes to it */
    actions: CollectionActions;
    /** The stack, as the page has it */
    entry: ListedEntryResponse;
    /** Closes the dialog */
    onClose: () => void;
};

/**
 * One stack in full, editable. The stack it can be combined with is looked for in the whole
 * collection.
 *
 * @returns the dialog
 */
export function CollectionStackDialog({ open, actions, entry, onClose }: CollectionStackDialogProps) {
    const { twin } = useStack(open.store, entry.uuid, entry.printing);
    const printing = usePrinting(entry.printing, entry.card) ?? null;
    return (
        <CollectionEntryDialog
            entry={entry}
            printing={printing}
            card={entry.card}
            collectionUuid={open.ref.id}
            mergeableWith={twin}
            onEdit={(edit) => actions.edit(entry, edit)}
            flushEdits={() => open.store.flush()}
            onStructureChanged={actions.refresh}
            onClose={onClose}
        />
    );
}
