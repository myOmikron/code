import clsx from "clsx";
import { EmptyState, notify } from "components";
import { useEffect, useMemo, useRef, useState } from "react";
import type { DragEvent } from "react";
import { useTranslation } from "react-i18next";
import type { ListedEntryResponse } from "src/api/generated";
import { useCardLabels } from "src/components/card-labels";
import { CollectionCardGroups } from "src/components/collection-card-groups";
import { ContextMenu, useContextMenu } from "src/components/context-menu";
import { DeckTagsDialog } from "src/components/deck-tags-dialog";
import { DeckViewDialog } from "src/components/deck-view-dialog";
import { ImportCollectionDialog } from "src/components/import-collection-dialog";
import { PrintingDialog } from "src/components/printing-dialog";
import { CollectionBar } from "src/components/workspace/collection/collection-bar";
import { CollectionDialogs } from "src/components/workspace/collection/collection-dialogs";
import type { CollectionDialogKind } from "src/components/workspace/collection/collection-dialogs";
import { CollectionHead } from "src/components/workspace/collection/collection-head";
import { CollectionPager } from "src/components/workspace/collection/collection-pager";
import { CollectionStackDialog } from "src/components/workspace/collection/collection-stack-dialog";
import { CollectionUnreadable } from "src/components/workspace/collection/collection-unreadable";
import { StackDeleteAlert } from "src/components/workspace/collection/stack-delete-alert";
import { TabLoading } from "src/components/workspace/collection/tab-collection-view";
import { useCardTags } from "src/components/workspace/collection/use-card-tags";
import { useCollectionActions } from "src/components/workspace/collection/use-collection-actions";
import { useCollectionTabs } from "src/components/workspace/collection/use-collection-tabs";
import { useCollectionPage } from "src/components/workspace/collection/use-open-collection";
import type { ReadyCollection } from "src/components/workspace/collection/use-open-collection";
import { useStackMenu } from "src/components/workspace/collection/use-stack-menu";
import { TabScroll } from "src/components/workspace/tab-scroll";
import { usePageShortcuts, useShortcutHelpOpen } from "src/context/shortcut-help-context";
import { usePickCard, useTabId, useTabShortcuts, useTabTail, useWorkspace } from "src/context/workspace-context";
import { COLLECTION_GROUPINGS, OWNER_COLLECTION_OFFER } from "src/utils/collection-view-settings";
import { DECK_VIEWS } from "src/utils/deck-view-settings";
import { parseCardUrl, resolveCardUrl } from "src/utils/scryfall";
import { useCollectionView } from "src/utils/use-collection-view";
import { collectionTail, parseCollectionTail } from "src/workspace/collection/collection-tab-view";
import type { CollectionTabView } from "src/workspace/collection/collection-tab-view";
import { cardColumns } from "src/workspace/deck/deck-tab-view";

/** How many stacks a page holds */
const PAGE_SIZE = 60;

/** How long typing has to pause before the server is asked, in ms */
const SEARCH_PAUSE = 300;

/** What lies over the cards besides the stack the URL names */
type Overlay = "import" | "tags" | "view" | "group" | CollectionDialogKind;

/** The properties for {@link CollectionCards} */
export type CollectionCardsProps = {
    /** The collection */
    open: ReadyCollection;
};

/**
 * The cards of a collection, a page at a time. The server orders, searches and pages them; every
 * change shows at once in all Tabs of the collection.
 *
 * @returns the view of a cards Tab
 */
export function CollectionCards({ open }: CollectionCardsProps) {
    const { store, ref, collection } = open;
    const [t] = useTranslation("collection");
    const labels = useCardLabels();
    const actions = useCollectionActions(open);
    const { tags, ...tagActions } = useCardTags();
    const { store: workspace } = useWorkspace();
    const id = useTabId();
    const pickCard = usePickCard();
    const helpOpen = useShortcutHelpOpen();
    const menu = useContextMenu<ListedEntryResponse>();

    const [tail, setTail] = useTabTail();
    const view = useMemo(() => parseCollectionTail(tail), [tail]);
    const [typed, setTyped] = useState<string | null>(null);
    const [overlay, setOverlay] = useState<Overlay | null>(null);
    const [active, setActive] = useState<string | null>(null);
    const [printingOf, setPrintingOf] = useState<ListedEntryResponse | null>(null);
    const [deleting, setDeleting] = useState<ListedEntryResponse | null>(null);
    const [dragOver, setDragOver] = useState(false);
    const field = useRef<HTMLInputElement>(null);
    const top = useRef<HTMLDivElement>(null);

    const go = (next: Partial<CollectionTabView>, step = false) => setTail(collectionTail({ ...view, ...next }), step);
    const toTop = () => top.current?.scrollIntoView({ block: "start" });
    const [settings, arrange] = useCollectionView(view, OWNER_COLLECTION_OFFER, (next) => {
        go(next);
        if (next.page !== undefined) toTop();
    });
    const { page, outdated, failed, reload } = useCollectionPage(store, {
        limit: PAGE_SIZE,
        offset: (view.page - 1) * PAGE_SIZE,
        sort: settings.sort,
        descending: settings.descending,
        group: settings.group,
        search: view.q,
    });
    const pages = page === undefined ? undefined : Math.max(1, Math.ceil(page.listed / PAGE_SIZE));

    useEffect(() => {
        if (typed === null) return;
        const timer = setTimeout(() => {
            setTyped(null);
            if (typed !== (view.q ?? "")) go({ q: typed === "" ? undefined : typed, page: 1 });
        }, SEARCH_PAUSE);
        return () => clearTimeout(timer);
    }, [typed]);

    const beyond = pages !== undefined && !outdated && view.page > pages;
    useEffect(() => {
        if (beyond) go({ page: pages });
    }, [beyond, pages]);

    const rows = page?.entries ?? [];
    const rowOf = (uuid: string | null | undefined) =>
        uuid == null ? null : (rows.find((entry) => entry.uuid === uuid) ?? null);
    const marked = rowOf(active);
    const inspected = view.card === undefined ? null : store.find(view.card);

    const inspect = (entry: ListedEntryResponse) => {
        pickCard({ printing: entry.printing, name: entry.card?.name ?? null, entry: entry.uuid });
        if (!workspace.showsPick(id, "card-details")) go({ card: entry.uuid }, true);
    };
    const changeQuantity = (entry: ListedEntryResponse, quantity: number) => {
        if (quantity < 1) setDeleting(entry);
        else actions.edit(entry, { quantity });
    };
    const sections = useStackMenu(tags, {
        onInspect: inspect,
        onPrinting: setPrintingOf,
        onChangeQuantity: changeQuantity,
        onToggleTag: actions.toggleTag,
        onManageTags: () => setOverlay("tags"),
        onDelete: setDeleting,
    });

    const quiet =
        overlay === null &&
        printingOf === null &&
        deleting === null &&
        inspected === null &&
        menu.open === null &&
        !helpOpen;
    const openBlock = useCollectionTabs(ref, quiet);
    const addCards = () => {
        const adding = openBlock("add-cards");
        requestAnimationFrame(() => {
            document.querySelector<HTMLInputElement>(`[data-tab="${adding}"] input[type="search"]`)?.focus();
        });
    };
    useTabShortcuts(
        {
            a: addCards,
            t: () => setOverlay("tags"),
            p: () => setPrintingOf(marked),
            "mod+f": () => {
                field.current?.focus();
                field.current?.select();
            },
            v: () => setOverlay("view"),
            g: () => setOverlay("group"),
            o: () => arrange({ descending: !settings.descending }),
            enter: () => marked !== null && inspect(marked),
            "+": () => marked !== null && changeQuantity(marked, marked.quantity + 1),
            "-": () => marked !== null && changeQuantity(marked, marked.quantity - 1),
            delete: () => setDeleting(marked),
            ...(collection.deck == null ? { e: () => setOverlay("edit"), s: () => setOverlay("share") } : {}),
        },
        quiet,
    );
    usePageShortcuts([
        { keys: "Enter", description: t("button.inspect-card") },
        { keys: "+ -", description: t("description.shortcut-quantity") },
        { keys: "Entf", description: t("button.delete-entry") },
        { keys: "A", description: t("button.add-cards") },
        { keys: "Ctrl/⌘ F", description: t("label.filter-cards") },
        { keys: "P", description: t("button.change-printing") },
        { keys: "T", description: t("button.manage-tags") },
        { keys: "V", description: t("label.view") },
        { keys: "G", description: t("label.grouping") },
        { keys: "O", description: t("accessibility.sort-descending") },
        ...(collection.deck == null
            ? [
                  { keys: "E", description: t("button.edit-collection") },
                  { keys: "S", description: t("button.share-collection") },
              ]
            : []),
        { keys: "2", description: t("heading.on-loan") },
        { keys: "3", description: t("heading.statistics") },
    ]);

    const takesDrop = (event: DragEvent) => event.dataTransfer.types.includes("text/uri-list");
    const drop = async (event: DragEvent) => {
        setDragOver(false);
        if (!takesDrop(event)) return;
        event.preventDefault();
        const coordinate = parseCardUrl(event.dataTransfer.getData("text/uri-list").split("\n")[0] ?? "");
        if (coordinate === null) {
            notify.error(t("toast.not-a-card-link"));
            return;
        }
        const printing = await resolveCardUrl(coordinate);
        if (printing === null) {
            notify.error(t("toast.unknown-card-link"));
            return;
        }
        if (await actions.file(printing)) notify.success(t("toast.card-filed", { name: printing.name }));
    };

    return (
        <TabScroll>
            <div ref={top} />
            <CollectionHead open={open} onDialog={setOverlay} onOpenBlock={openBlock} />
            <CollectionBar
                copies={page?.total_copies}
                query={typed ?? view.q ?? ""}
                onQuery={setTyped}
                field={field}
                settings={settings}
                views={settings.group === "none" ? DECK_VIEWS.filter((option) => option !== "stack") : DECK_VIEWS}
                onArrange={arrange}
                onImport={() => setOverlay("import")}
                onAdd={addCards}
            />
            <div
                aria-busy={outdated}
                onDragOver={(event) => {
                    if (!takesDrop(event)) return;
                    event.preventDefault();
                    event.dataTransfer.dropEffect = "copy";
                    setDragOver(true);
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={(event) => void drop(event)}
                className={clsx(
                    "m-3 min-h-40 rounded-lg transition-opacity @xl:m-4",
                    outdated && "opacity-60",
                    dragOver && "outline-2 outline-offset-4 outline-blue-500 outline-dashed",
                )}
            >
                {page === undefined ? (
                    failed ? (
                        <CollectionUnreadable onRetry={reload} />
                    ) : (
                        <TabLoading />
                    )
                ) : page.total === 0 ? (
                    <EmptyState
                        variant={"bare"}
                        title={view.q !== undefined ? t("heading.no-hits") : t("heading.no-entries")}
                        description={view.q !== undefined ? t("description.no-hits") : t("description.no-entries")}
                    />
                ) : (
                    <CollectionCardGroups
                        entries={rows}
                        groups={page.groups}
                        grouping={settings.group}
                        view={settings.view}
                        size={settings.size}
                        columns={cardColumns(settings.size)}
                        tags={tags}
                        sort={settings.sort}
                        descending={settings.descending}
                        onSort={(sort, descending) => arrange({ sort, descending })}
                        selected={active}
                        onActivate={(entry) => setActive(entry.uuid)}
                        onInspect={inspect}
                        onChangeQuantity={changeQuantity}
                        onDelete={setDeleting}
                        onMenu={menu.openAt}
                    />
                )}
            </div>
            <CollectionPager
                page={Math.min(view.page, pages ?? 1)}
                pages={pages ?? 1}
                onChange={(next) => {
                    go({ page: next }, true);
                    toTop();
                }}
            />

            <ContextMenu
                title={menu.open?.item.card?.name ?? t("label.unknown-printing")}
                at={menu.open?.at ?? null}
                sections={menu.open === null ? [] : sections(rowOf(menu.open.item.uuid) ?? menu.open.item)}
                onClose={menu.close}
            />
            {inspected !== null && (
                <CollectionStackDialog
                    open={open}
                    actions={actions}
                    entry={inspected}
                    onClose={() => go({ card: undefined })}
                />
            )}
            <DeckViewDialog
                choosing={overlay === "view" || overlay === "group" ? overlay : null}
                view={settings.view}
                views={settings.group === "none" ? DECK_VIEWS.filter((option) => option !== "stack") : DECK_VIEWS}
                grouping={settings.group}
                groupings={COLLECTION_GROUPINGS}
                groupingLabel={labels.grouping}
                onChangeView={(next) => arrange({ view: next })}
                onChangeGrouping={(group) => arrange({ group })}
                onClose={() => setOverlay(null)}
            />
            <ImportCollectionDialog
                open={overlay === "import"}
                collectionUuid={ref.id}
                onClose={() => setOverlay(null)}
                onImported={actions.refresh}
            />
            <PrintingDialog
                card={printingOf?.card == null ? null : { name: printingOf.card.name, printing: printingOf.printing }}
                onPick={(printing) => {
                    if (printingOf !== null) void actions.setPrinting(printingOf, printing);
                    setPrintingOf(null);
                }}
                onClose={() => setPrintingOf(null)}
            />
            <DeckTagsDialog
                open={overlay === "tags"}
                tags={tags}
                scope={"global"}
                {...tagActions}
                onClose={() => setOverlay(null)}
            />
            <CollectionDialogs
                collection={collection}
                dialog={overlay === "edit" || overlay === "share" || overlay === "delete" ? overlay : null}
                onChangeDialog={setOverlay}
            />
            <StackDeleteAlert
                entry={deleting}
                onDelete={(entry) => void actions.remove(entry)}
                onClose={() => setDeleting(null)}
            />
        </TabScroll>
    );
}
