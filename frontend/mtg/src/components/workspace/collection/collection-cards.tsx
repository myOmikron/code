import clsx from "clsx";
import { EmptyState } from "components";
import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import type { ListedEntryResponse } from "src/api/generated";
import { useCardLabels } from "src/components/card-labels";
import { CollectionCardGroups } from "src/components/collection-card-groups";
import { ContextMenu, useContextMenu } from "src/components/context-menu";
import { DeckViewDialog } from "src/components/deck-view-dialog";
import { ImportCollectionDialog } from "src/components/import-collection-dialog";
import { PrintingDialog } from "src/components/printing-dialog";
import { cardDragSource } from "src/components/workspace/card-drag-source";
import { CollectionBar } from "src/components/workspace/collection/collection-bar";
import { CollectionDialogs } from "src/components/workspace/collection/collection-dialogs";
import type { CollectionDialogKind } from "src/components/workspace/collection/collection-dialogs";
import { CollectionHead } from "src/components/workspace/collection/collection-head";
import { CollectionPager } from "src/components/workspace/collection/collection-pager";
import { CollectionStackDialog } from "src/components/workspace/collection/collection-stack-dialog";
import { CollectionUnreadable } from "src/components/workspace/collection/collection-unreadable";
import { StackDeleteAlert } from "src/components/workspace/collection/stack-delete-alert";
import { useCardTags } from "src/components/workspace/collection/use-card-tags";
import { useCollectionActions } from "src/components/workspace/collection/use-collection-actions";
import { useCollectionTabs } from "src/components/workspace/collection/use-collection-tabs";
import { useCollectionPage } from "src/components/workspace/collection/use-open-collection";
import type { ReadyCollection } from "src/components/workspace/collection/use-open-collection";
import { useStackMenu } from "src/components/workspace/collection/use-stack-menu";
import { TabLoading } from "src/components/workspace/tab-loading";
import { useManageTags } from "src/components/workspace/tags/use-manage-tags";
import { useCollectionTagFilter } from "src/components/workspace/tags/use-tag-filter";
import { TabScroll } from "src/components/workspace/tab-scroll";
import { useCardTarget } from "src/components/workspace/use-card-drop";
import { useOpenAddCards } from "src/components/workspace/use-open-add-cards";
import { useEntryTouch } from "src/components/workspace/use-entry-touch";
import { usePointedCard } from "src/components/workspace/use-pointed-card";
import { useSendMenu } from "src/components/workspace/use-send-menu";
import { useShowCard } from "src/components/workspace/use-show-card";
import { usePageShortcuts, useShortcutHelpOpen } from "src/context/shortcut-help-context";
import {
    useKeepTab,
    useTabActive,
    useTabId,
    useTabShortcuts,
    useTabTail,
    useWorkspace,
} from "src/context/workspace-context";
import { useFlippedCards } from "src/utils/use-flipped-cards";
import type { HeldCard } from "src/workspace/card-drop";
import { COLLECTION_GROUPINGS, OWNER_COLLECTION_OFFER } from "src/utils/collection-view-settings";
import { DECK_VIEWS } from "src/utils/deck-view-settings";
import { useCollectionView } from "src/utils/use-collection-view";
import { collectionTail, parseCollectionTail } from "src/workspace/collection/collection-tab-view";
import type { CollectionTabView } from "src/workspace/collection/collection-tab-view";
import { cardColumns } from "src/workspace/deck/deck-tab-view";

/** How many stacks a page holds */
const PAGE_SIZE = 60;

/** How long typing has to pause before the server is asked, in ms */
const SEARCH_PAUSE = 300;

/** What lies over the cards besides the stack the URL names */
type Overlay = "import" | "view" | "group" | CollectionDialogKind;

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
    const [tg] = useTranslation();
    const labels = useCardLabels();
    const actions = useCollectionActions(open);
    const { tags } = useCardTags();
    const { store: workspace } = useWorkspace();
    const id = useTabId();
    const keep = useKeepTab();
    const tabActive = useTabActive();
    const showCard = useShowCard();
    const manageTags = useManageTags();
    const helpOpen = useShortcutHelpOpen();
    const menu = useContextMenu<ListedEntryResponse>();

    const [tail, setTail] = useTabTail();
    const view = useMemo(() => parseCollectionTail(tail), [tail]);
    const [typed, setTyped] = useState<string | null>(null);
    const [overlay, setOverlay] = useState<Overlay | null>(null);
    const pointer = usePointedCard();
    const [printingOf, setPrintingOf] = useState<ListedEntryResponse | null>(null);
    const [deleting, setDeleting] = useState<ListedEntryResponse | null>(null);
    const field = useRef<HTMLInputElement>(null);
    const top = useRef<HTMLDivElement>(null);

    const go = (next: Partial<CollectionTabView>, step = false) => setTail(collectionTail({ ...view, ...next }), step);
    const toTop = () => top.current?.scrollIntoView({ block: "start" });
    const [settings, arrange] = useCollectionView(view, OWNER_COLLECTION_OFFER, (next) => {
        go(next);
        if (next.page !== undefined) toTop();
    });
    const filtering = useCollectionTagFilter(ref);
    const chosen = useMemo(() => [...filtering.chosen].sort(), [filtering.chosen]);
    const { page, outdated, failed, reload } = useCollectionPage(store, {
        limit: PAGE_SIZE,
        offset: (view.page - 1) * PAGE_SIZE,
        sort: settings.sort,
        descending: settings.descending,
        group: settings.group,
        search: view.q,
        tags: chosen.length > 0 ? chosen : undefined,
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

    const narrowed = chosen.join();
    const narrowedBefore = useRef(narrowed);
    useEffect(() => {
        if (narrowedBefore.current !== narrowed) toTop();
        narrowedBefore.current = narrowed;
    }, [narrowed]);

    const beyond = pages !== undefined && !outdated && view.page > pages;
    useEffect(() => {
        if (beyond) go({ page: pages });
    }, [beyond, pages]);

    const rows = page?.entries ?? [];
    const rowOf = (uuid: string | null | undefined) =>
        uuid == null ? null : (rows.find((entry) => entry.uuid === uuid) ?? null);
    const atPointer = (act: (entry: ListedEntryResponse) => void) => () => {
        const entry = rowOf(pointer.read());
        if (entry !== null) act(entry);
    };
    const linked = view.card === undefined ? null : store.find(view.card);
    const inspected = workspace.phone ? linked : null;

    const flipped = useFlippedCards();
    const touch = useEntryTouch(ref, rowOf, flipped.isFlipped);
    const inspect = (entry: ListedEntryResponse) => {
        const shows = showCard({ printing: entry.printing, name: entry.card?.name ?? null, entry: entry.uuid });
        if (!shows) go({ card: entry.uuid }, true);
    };
    const leadsToCard = !workspace.phone && linked !== null;
    useEffect(() => {
        if (!leadsToCard || !tabActive) return;
        go({ card: undefined });
        inspect(linked);
    }, [leadsToCard, tabActive]);
    const changeQuantity = (entry: ListedEntryResponse, quantity: number) => {
        if (quantity < 1) setDeleting(entry);
        else actions.edit(entry, { quantity });
    };
    const sections = useStackMenu(tags, {
        onInspect: inspect,
        onPrinting: setPrintingOf,
        onChangeQuantity: changeQuantity,
        onToggleTag: actions.toggleTag,
        onManageTags: manageTags,
        onDelete: setDeleting,
    });

    const physicalDeck = collection.deck != null;
    const send = useSendMenu();
    const heldOf = (entry: ListedEntryResponse): HeldCard => ({
        from: "collection",
        collection: ref.id,
        physicalDeck,
        entry,
        tab: id,
    });
    const sectionsOf = (entry: ListedEntryResponse) => {
        const [first, ...rest] = sections(entry);
        return [first, send.section(heldOf(entry)), ...rest];
    };

    const quiet =
        overlay === null &&
        printingOf === null &&
        deleting === null &&
        inspected === null &&
        menu.open === null &&
        !send.open &&
        !helpOpen;
    const openBlock = useCollectionTabs(ref, quiet);
    const addCards = useOpenAddCards(ref);
    useTabShortcuts(
        {
            a: addCards,
            t: manageTags,
            p: atPointer(setPrintingOf),
            "mod+f": () => {
                field.current?.focus();
                field.current?.select();
            },
            v: () => setOverlay("view"),
            g: () => setOverlay("group"),
            o: () => arrange({ descending: !settings.descending }),
            enter: atPointer(inspect),
            "+": atPointer((entry) => changeQuantity(entry, entry.quantity + 1)),
            "-": atPointer((entry) => changeQuantity(entry, entry.quantity - 1)),
            delete: atPointer(setDeleting),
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
        { keys: "T", description: tg("button.manage-tags") },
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

    const target = useCardTarget(
        () => ({ to: "collection", collection: ref.id, name: collection.name, physicalDeck }),
        keep,
    );
    const source = cardDragSource((uuid) => {
        const entry = rowOf(uuid);
        return entry === null ? null : heldOf(entry);
    });

    return (
        <div className={"h-full"} {...target.handlers}>
            <TabScroll>
                <div ref={top} />
                <CollectionHead open={open} onDialog={setOverlay} onOpenBlock={openBlock} />
                <CollectionBar
                    copies={page?.total_copies}
                    query={typed ?? view.q ?? ""}
                    onQuery={setTyped}
                    field={field}
                    tags={tags}
                    filtering={filtering}
                    settings={settings}
                    views={settings.group === "none" ? DECK_VIEWS.filter((option) => option !== "stack") : DECK_VIEWS}
                    onArrange={arrange}
                    onImport={() => setOverlay("import")}
                    onAdd={addCards}
                />
                <div
                    aria-busy={outdated}
                    {...source}
                    {...touch.handlers}
                    className={clsx(
                        "m-3 min-h-40 rounded-lg transition-opacity @xl:m-4",
                        outdated && "opacity-60",
                        target.over !== null && "outline-2 outline-offset-4 outline-blue-500 outline-dashed",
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
                            title={
                                chosen.length > 0 || view.q !== undefined
                                    ? t("heading.no-hits")
                                    : t("heading.no-entries")
                            }
                            description={
                                chosen.length > 0
                                    ? tg("description.no-cards-tagged")
                                    : view.q !== undefined
                                      ? t("description.no-hits")
                                      : t("description.no-entries")
                            }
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
                            selected={pointer.shown}
                            onActivate={(entry) => pointer.point(entry.uuid)}
                            onInspect={inspect}
                            onChangeQuantity={changeQuantity}
                            onDelete={setDeleting}
                            onMenu={menu.openAt}
                            isFlipped={(entry) => flipped.isFlipped(entry.uuid)}
                            onFlip={(entry) => {
                                flipped.toggle(entry.uuid);
                                touch.touch(entry, !flipped.isFlipped(entry.uuid));
                            }}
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
                    sections={menu.open === null ? [] : sectionsOf(rowOf(menu.open.item.uuid) ?? menu.open.item)}
                    onClose={menu.close}
                />
                {send.dialog}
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
                    card={
                        printingOf?.card == null ? null : { name: printingOf.card.name, printing: printingOf.printing }
                    }
                    onPick={(printing) => {
                        if (printingOf !== null) void actions.setPrinting(printingOf, printing);
                        setPrintingOf(null);
                    }}
                    onClose={() => setPrintingOf(null)}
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
        </div>
    );
}
