import { notify } from "components";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Api } from "src/api/api";
import type { DeckTagResponse, ListedEntryResponse } from "src/api/generated";
import type { ReadyCollection } from "src/components/workspace/collection/use-open-collection";
import { useKeepTab } from "src/context/workspace-context";
import { defaultFinish } from "src/utils/default-finish";
import { marketPriceCents } from "src/utils/prices";
import type { Printing } from "src/utils/scryfall";
import type { EntryEdit } from "src/utils/use-entry-mutations";
import { catalogCard } from "src/workspace/deck/catalog-card";

/** The ways a view changes a collection: they say in a toast what happened, and keep the Tab open */
export type CollectionActions = {
    /** Files one copy of a printing, answers whether it was filed */
    file: (printing: Printing) => Promise<boolean>;
    /** Takes one copy of a printing out, answers whether there was one */
    take: (printing: Printing) => Promise<boolean>;
    /** Edits a stack */
    edit: (entry: ListedEntryResponse, edit: EntryEdit) => void;
    /** Removes a stack */
    remove: (entry: ListedEntryResponse) => Promise<void>;
    /** Files a stack under another printing of its card */
    setPrinting: (entry: ListedEntryResponse, printing: Printing) => Promise<void>;
    /** Puts a card-wide tag on a stack's card or takes it off */
    toggleTag: (entry: ListedEntryResponse, tag: DeckTagResponse, on: boolean) => void;
    /** Moves copies of a stack into a new one */
    split: (entry: ListedEntryResponse, quantity: number) => Promise<void>;
    /** Folds two stacks of the same shape together */
    merge: (entry: ListedEntryResponse, twin: string) => Promise<void>;
    /** Writes what waits and reads the collection again, after a dialog wrote to it */
    refresh: () => Promise<void>;
};

/**
 * The changes to an open collection, for a view to offer
 *
 * @param open the collection
 *
 * @returns the changes
 */
export function useCollectionActions(open: Pick<ReadyCollection, "ref" | "store">): CollectionActions {
    const { store, ref } = open;
    const [t] = useTranslation("collection");
    const keep = useKeepTab();
    return useMemo(
        () => ({
            file: async (printing) => {
                keep();
                const finish = defaultFinish(printing.finishes);
                return store.file({
                    printing: printing.id,
                    quantity: 1,
                    condition: "NearMint",
                    finish,
                    signed: false,
                    purchase_price_cents: marketPriceCents(printing, finish),
                    acquired_at: null,
                });
            },
            take: async (printing) => {
                keep();
                return store.take(printing.id, defaultFinish(printing.finishes));
            },
            edit: (entry, edit) => {
                keep();
                void store.edit(entry.uuid, edit);
            },
            remove: async (entry) => {
                keep();
                if (await store.remove(entry.uuid)) notify.success(t("toast.entry-deleted"));
            },
            setPrinting: async (entry, printing) => {
                keep();
                const written = store.edit(entry.uuid, { printing: printing.id }, catalogCard(printing));
                await store.flush();
                if (await written) notify.success(t("toast.printing-changed"));
            },
            toggleTag: (entry, tag, on) => {
                keep();
                void store.toggleTag(entry.uuid, tag.uuid, on);
            },
            split: async (entry, quantity) => {
                keep();
                if (await store.write(() => Api.collections.entries.split(ref.id, entry.uuid, { quantity })))
                    notify.success(t("toast.entry-split"));
            },
            merge: async (entry, twin) => {
                keep();
                if (await store.write(() => Api.collections.entries.merge(ref.id, [entry.uuid, twin])))
                    notify.success(t("toast.entries-merged"));
            },
            refresh: async () => {
                await store.write(async () => undefined);
            },
        }),
        [store, ref.id, keep, t],
    );
}
