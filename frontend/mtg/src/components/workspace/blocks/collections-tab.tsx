import {
    ArchiveBoxIcon,
    ArrowTopRightOnSquareIcon,
    PencilSquareIcon,
    PlusIcon,
    ShareIcon,
    TrashIcon,
} from "@heroicons/react/20/solid";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { EmptyState, Text, notify } from "components";
import { useState } from "react";
import type { MouseEvent } from "react";
import { useTranslation } from "react-i18next";
import type { CollectionOverviewResponse, CollectionResponse } from "src/api/generated";
import { CollectionDialog } from "src/components/collection-dialog";
import { CollectionTile } from "src/components/collection-tile";
import type { CollectionTileProps } from "src/components/collection-tile";
import { ContextMenu, useContextMenu } from "src/components/context-menu";
import type { ContextMenuSection } from "src/components/context-menu";
import { PrimaryButton } from "src/components/primary-button";
import { CollectionDialogs } from "src/components/workspace/collection/collection-dialogs";
import type { CollectionDialogKind } from "src/components/workspace/collection/collection-dialogs";
import { CollectionRow } from "src/components/workspace/collection/collection-row";
import { CollectionUnreadable } from "src/components/workspace/collection/collection-unreadable";
import { TabLoading } from "src/components/workspace/collection/tab-collection-view";
import { TabScroll } from "src/components/workspace/tab-scroll";
import { useCollectionTarget } from "src/components/workspace/use-card-drop";
import { usePageShortcuts, useShortcutHelpOpen } from "src/context/shortcut-help-context";
import { useOpenPlace, useTabShortcuts, useTabShown, useWorkspaceState } from "src/context/workspace-context";
import { formatCurrency } from "src/utils/format";
import { COLLECTIONS_KEY } from "src/workspace/collection/collection-key";
import { collectionPlace } from "src/workspace/collection/collection-place";
import { collectionTotalsQuery, collectionsQuery } from "src/workspace/collection/collection-queries";

/**
 * One collection as a tile that takes cards which are dropped on it
 *
 * @returns the tile
 */
function DropTile({ selected, ...tile }: CollectionTileProps) {
    const { over, handlers } = useCollectionTarget(tile.overview.collection);
    return <CollectionTile {...tile} selected={selected === true || over !== null} drop={handlers} />;
}

/**
 * The reader's collections. A single click opens a preview of the cards, a double click keeps it.
 *
 * @returns the view
 */
export function CollectionsTab() {
    const [t] = useTranslation("collection");
    const [tg] = useTranslation();
    const shown = useTabShown();
    const client = useQueryClient();
    const lists = useQuery({ ...collectionsQuery, enabled: shown });
    const totals = useQuery({ ...collectionTotalsQuery, enabled: shown }).data;
    const openPlace = useOpenPlace();
    const active = useWorkspaceState((state) => state.actives.collection?.id);
    const helpOpen = useShortcutHelpOpen();
    const menu = useContextMenu<CollectionOverviewResponse>();
    const [selected, setSelected] = useState<string | null>(null);
    const [creating, setCreating] = useState(false);
    const [dialog, setDialog] = useState<CollectionDialogKind | null>(null);
    const [subject, setSubject] = useState<string | null>(null);

    const collections = lists.data ?? [];
    const named = (uuid: string | null) => collections.find((one) => one.collection.uuid === uuid) ?? null;
    const marked = named(selected);

    const open = ({ uuid, name }: CollectionResponse, preview: boolean) =>
        openPlace(collectionPlace(uuid), { preview, info: { name } });
    const follow = (event: MouseEvent, { collection }: CollectionOverviewResponse, keep: boolean) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey) return;
        event.preventDefault();
        open(collection, !keep);
    };
    const ask = (kind: CollectionDialogKind, overview: CollectionOverviewResponse | null) => {
        if (overview === null) return;
        setSubject(overview.collection.uuid);
        setDialog(kind);
    };

    useTabShortcuts(
        {
            a: () => setCreating(true),
            enter: () => marked !== null && open(marked.collection, false),
            e: () => ask("edit", marked),
            s: () => ask("share", marked),
            delete: () => ask("delete", marked),
        },
        !creating && dialog === null && menu.open === null && !helpOpen,
    );
    usePageShortcuts([
        { keys: "A", description: t("button.create-collection") },
        { keys: "Enter", description: t("button.open-collection") },
        { keys: "E", description: t("button.edit-collection") },
        { keys: "S", description: tg("button.share-ellipsis") },
        { keys: "Entf", description: t("button.delete-collection") },
    ]);

    if (lists.data === undefined) {
        return lists.isError ? (
            <CollectionUnreadable list={true} onRetry={() => void lists.refetch()} />
        ) : (
            <TabLoading />
        );
    }

    const sectionsFor = (overview: CollectionOverviewResponse): Array<ContextMenuSection> => [
        {
            key: "collection",
            items: [
                {
                    key: "open",
                    label: t("button.open-collection"),
                    icon: <ArrowTopRightOnSquareIcon />,
                    onSelect: () => open(overview.collection, false),
                },
                {
                    key: "share",
                    label: tg("button.share-ellipsis"),
                    icon: <ShareIcon />,
                    onSelect: () => ask("share", overview),
                },
                {
                    key: "edit",
                    label: t("button.edit-collection"),
                    icon: <PencilSquareIcon />,
                    onSelect: () => ask("edit", overview),
                },
            ],
        },
        {
            key: "delete",
            items: [
                {
                    key: "delete",
                    label: t("button.delete-collection"),
                    icon: <TrashIcon />,
                    tone: "danger",
                    onSelect: () => ask("delete", overview),
                },
            ],
        },
    ];

    return (
        <div className={"flex h-full flex-col"}>
            <header className={"flex shrink-0 items-center justify-between gap-3 p-3 @md:px-4"}>
                <Text className={"flex min-w-0 flex-wrap items-center gap-x-1.5 text-xs/5!"}>
                    <span>{t("label.collection-count", { count: collections.length })}</span>
                    {totals !== undefined && collections.length > 0 && (
                        <>
                            <span aria-hidden={true}>·</span>
                            <span className={"tabular-nums"}>{t("label.card-count", { cards: totals.cards })}</span>
                            {totals.price_eur_cents > 0 && (
                                <>
                                    <span aria-hidden={true}>·</span>
                                    <span className={"tabular-nums"}>
                                        {formatCurrency(totals.price_eur_cents / 100)}
                                    </span>
                                </>
                            )}
                        </>
                    )}
                </Text>
                <PrimaryButton
                    onClick={() => setCreating(true)}
                    aria-label={t("button.create-collection")}
                    className={"shrink-0"}
                >
                    <PlusIcon />
                    <span className={"@max-md:sr-only"}>{t("button.create-collection")}</span>
                </PrimaryButton>
            </header>
            <TabScroll className={"flex-1"}>
                {collections.length === 0 ? (
                    <EmptyState
                        variant={"bare"}
                        icon={<ArchiveBoxIcon />}
                        title={t("heading.no-collections")}
                        description={t("description.no-collections")}
                    />
                ) : (
                    <>
                        <ul className={"flex flex-col gap-0.5 px-1 pb-4 @md:hidden"}>
                            {collections.map((overview) => (
                                <CollectionRow
                                    key={overview.collection.uuid}
                                    overview={overview}
                                    active={active === overview.collection.uuid}
                                    selected={selected === overview.collection.uuid}
                                    onActivate={() => setSelected(overview.collection.uuid)}
                                    onOpen={(event, keep) => follow(event, overview, keep)}
                                    onMenu={menu.openAt}
                                />
                            ))}
                        </ul>
                        <ul
                            className={
                                "hidden gap-4 px-4 pt-1 pb-4 @md:grid @2xl:grid-cols-2 @5xl:grid-cols-3 @7xl:grid-cols-4"
                            }
                        >
                            {collections.map((overview) => (
                                <DropTile
                                    key={overview.collection.uuid}
                                    overview={overview}
                                    selected={selected === overview.collection.uuid}
                                    onActivate={() => setSelected(overview.collection.uuid)}
                                    onOpen={(event, keep) => follow(event, overview, keep)}
                                    onMenu={menu.openAt}
                                />
                            ))}
                        </ul>
                    </>
                )}
            </TabScroll>

            <ContextMenu
                title={menu.open?.item.collection.name}
                at={menu.open?.at ?? null}
                sections={menu.open === null ? [] : sectionsFor(menu.open.item)}
                onClose={menu.close}
            />
            <CollectionDialog
                open={creating}
                collection={null}
                onClose={() => setCreating(false)}
                onSaved={(created) => {
                    setCreating(false);
                    notify.success(t("toast.collection-created"));
                    void client.invalidateQueries({ queryKey: COLLECTIONS_KEY });
                    if (created !== null) open(created, false);
                }}
            />
            <CollectionDialogs
                collection={named(subject)?.collection ?? null}
                dialog={dialog}
                onChangeDialog={setDialog}
            />
        </div>
    );
}
