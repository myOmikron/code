import { MinusIcon, PlusIcon, TrashIcon } from "@heroicons/react/20/solid";
import { Button } from "components";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { ListedEntryResponse } from "src/api/generated";
import { unitPrice } from "src/components/card-view";
import { CollectionEntryForm } from "src/components/collection-entry-form";
import { DeckPrintingPicker } from "src/components/deck-printing-picker";
import { CardDetailsView } from "src/components/workspace/card-details-view";
import { StackDeleteAlert } from "src/components/workspace/collection/stack-delete-alert";
import { StackTags } from "src/components/workspace/collection/stack-tags";
import { useCollectionActions } from "src/components/workspace/collection/use-collection-actions";
import type { CollectionActions } from "src/components/workspace/collection/use-collection-actions";
import { useStack } from "src/components/workspace/collection/use-open-collection";
import type { ReadyCollection } from "src/components/workspace/collection/use-open-collection";
import { PrintingDetails } from "src/components/workspace/printing-details";
import { usePrinting } from "src/components/workspace/use-printing";
import { formatCurrency } from "src/utils/format";

/** The properties for {@link CollectionCardDetails} */
export type CollectionCardDetailsProps = {
    /** The collection */
    open: ReadyCollection;
    /** The stack that was picked */
    uuid: string;
    /** The printing it held then */
    printing: string;
};

/**
 * A stack of a collection in full, with everything that can be changed about it
 *
 * @returns the card, only as a card to look at once the stack is gone
 */
export function CollectionCardDetails({ open, uuid, printing }: CollectionCardDetailsProps) {
    const { entry, twin } = useStack(open.store, uuid, printing);
    const actions = useCollectionActions(open);
    if (entry === undefined) return <CardDetailsView printing={undefined} />;
    if (entry === null) return <PrintingDetails printing={open.store.printingOf(uuid, printing)} />;
    return <EditedStack entry={entry} twin={twin} actions={actions} />;
}

/** The properties for {@link EditedStack} */
type EditedStackProps = {
    /** The stack */
    entry: ListedEntryResponse;
    /** Another stack of the same shape, `null` for none */
    twin: ListedEntryResponse | null;
    /** The changes to the collection */
    actions: CollectionActions;
};

/**
 * The stack with its fields, its tags and its other printings
 *
 * @returns the card
 */
function EditedStack({ entry, twin, actions }: EditedStackProps) {
    const [t] = useTranslation("collection");
    const printing = usePrinting(entry.printing, entry.card);
    const [deleting, setDeleting] = useState(false);
    const price = unitPrice(entry);
    return (
        <CardDetailsView
            printing={printing}
            market={entry.card}
            finish={entry.finish}
            details={[
                {
                    label: t("label.quantity"),
                    value: (
                        <span className={"flex items-center gap-1"}>
                            <Button
                                plain={true}
                                aria-label={t("accessibility.decrease-quantity")}
                                onClick={() =>
                                    entry.quantity > 1
                                        ? actions.edit(entry, { quantity: entry.quantity - 1 })
                                        : setDeleting(true)
                                }
                            >
                                <MinusIcon />
                            </Button>
                            <span data-quantity={entry.quantity} className={"min-w-6 text-center tabular-nums"}>
                                {entry.quantity}
                            </span>
                            <Button
                                plain={true}
                                aria-label={t("accessibility.increase-quantity")}
                                onClick={() => actions.edit(entry, { quantity: entry.quantity + 1 })}
                            >
                                <PlusIcon />
                            </Button>
                        </span>
                    ),
                },
                ...(price === null
                    ? []
                    : [{ label: t("label.stack-value"), value: formatCurrency(price * entry.quantity) }]),
            ]}
        >
            <StackTags entry={entry} onToggle={(tag, on) => actions.toggleTag(entry, tag, on)} />
            <CollectionEntryForm
                entry={entry}
                printing={printing ?? null}
                twin={twin}
                hidesQuantity={true}
                onEdit={(edit) => actions.edit(entry, edit)}
                onSplit={(quantity) => actions.split(entry, quantity)}
                onMerge={(other) => actions.merge(entry, other.uuid)}
            />
            {entry.card != null && (
                <DeckPrintingPicker
                    name={entry.card.name}
                    current={entry.printing}
                    inTab={true}
                    onPick={(next) => void actions.setPrinting(entry, next)}
                />
            )}
            <div>
                <Button outline={true} onClick={() => setDeleting(true)}>
                    <TrashIcon />
                    {t("button.delete-entry")}
                </Button>
            </div>
            <StackDeleteAlert
                entry={deleting ? entry : null}
                onDelete={(gone) => void actions.remove(gone)}
                onClose={() => setDeleting(false)}
            />
        </CardDetailsView>
    );
}
