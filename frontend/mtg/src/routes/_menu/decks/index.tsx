import { createFileRoute, useNavigate, useRouter } from "@tanstack/react-router";
import {
    ArrowRightStartOnRectangleIcon,
    ArrowTopRightOnSquareIcon,
    CubeIcon,
    FireIcon,
    FolderIcon,
    FolderMinusIcon,
    FolderPlusIcon,
    MagnifyingGlassIcon,
    PencilSquareIcon,
    PrinterIcon,
    RectangleStackIcon,
    ShareIcon,
    TrashIcon,
} from "@heroicons/react/20/solid";
import { Button, EmptyState, Heading, Input, InputGroup, Text, notify } from "components";
import { PrimaryButton } from "src/components/primary-button";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Api } from "src/api/api";
import type { DeckFolderResponse, DeckOverviewResponse, SharedWithMeDeckResponse } from "src/api/generated";
import { DeckDeleteDialog } from "src/components/deck-delete-dialog";
import { DeckFolderDeleteDialog } from "src/components/deck-folder-delete-dialog";
import { DeckFolderFormDialog } from "src/components/deck-folder-form-dialog";
import type { DeckFolderFormTarget } from "src/components/deck-folder-form-dialog";
import { DeckFolderPath } from "src/components/deck-folder-path";
import { DeckFolderTile } from "src/components/deck-folder-tile";
import { DeckFolderTree } from "src/components/deck-folder-tree";
import { DeckFormatGroups } from "src/components/deck-format-groups";
import { DeckDialog } from "src/components/deck-dialog";
import { DeckDissolveDialog } from "src/components/deck-dissolve-dialog";
import { DeckLeaveDialog } from "src/components/deck-leave-dialog";
import { ContextMenu, useContextMenu } from "src/components/context-menu";
import type { ContextMenuSection } from "src/components/context-menu";
import { DeckSectionHeading } from "src/components/deck-section-heading";
import { DeckTile } from "src/components/deck-tile";
import { RequireAccount } from "src/components/require-account";
import { useAccount } from "src/context/account";
import { ShareDialog } from "src/components/share-dialog";
import { useFolderDrag } from "src/utils/deck-folder-drag";
import { UNFILED, byFolder, flattenTree, folderOptions, folderTree, pathLabel } from "src/utils/deck-folders";
import type { Dragged, FolderNode } from "src/utils/deck-folders";
import { deckCardsRoute } from "src/utils/deck-rights";
import { formatCurrency } from "src/utils/format";
import { useShortcuts } from "src/utils/use-shortcuts";
import { useShortcutHelpOpen } from "src/context/shortcut-help-context";

/** Which part of the decks the page shows */
export type DecksSearch = {
    /** The open folder's id, `unfiled` for the decks on no shelf, missing for all decks */
    folder?: string | undefined;
};

export const Route = createFileRoute("/_menu/decks/")({
    loader: async () => {
        const [decks, offered, shelves, shared] = await Promise.all([
            Api.decks.list(),
            Api.decks.formats(),
            Api.folders.list(),
            Api.decks.sharedWithMe(),
        ]);
        return { decks, formats: offered.formats, folders: shelves.folders, shared: shared.decks };
    },
    validateSearch: (search: Record<string, unknown>): DecksSearch => ({
        folder: typeof search.folder === "string" && search.folder !== "" ? search.folder : undefined,
    }),
    component: RouteComponent,
});

/**
 * The account's decks, by the face at the head of each.
 *
 * The folders form a tree beside the decks, and the page shows one place in it
 * at a time: the folders lying there, then its decks sorted by format. At the
 * top those are the decks on no shelf. On a narrow screen the tree gives way to
 * the folder tiles and the path. A search looks through every folder at once.
 * The decks other accounts shared with this one follow under "Shared with me",
 * on no shelf of this account's.
 *
 * @returns the page
 */
function RouteComponent() {
    const [t] = useTranslation("deck");
    const [tg] = useTranslation();
    const { decks, formats, folders, shared } = Route.useLoaderData();
    const router = useRouter();
    const navigate = useNavigate();
    const { folder: wantedFolder } = Route.useSearch();
    const shortcutHelpOpen = useShortcutHelpOpen();

    const [dialog, setDialog] = useState<{ deck: DeckOverviewResponse | null } | null>(null);
    const [sharing, setSharing] = useState<DeckOverviewResponse | null>(null);
    const [confirming, setConfirming] = useState<DeckOverviewResponse | null>(null);
    const [dissolving, setDissolving] = useState<DeckOverviewResponse | null>(null);
    const [leaving, setLeaving] = useState<DeckOverviewResponse | null>(null);
    const [folderForm, setFolderForm] = useState<DeckFolderFormTarget | null>(null);
    const [deletingFolder, setDeletingFolder] = useState<DeckFolderResponse | null>(null);
    const { account } = useAccount();
    const [selected, setSelected] = useState<string | null>(null);
    const menu = useContextMenu<DeckOverviewResponse>();
    const folderMenu = useContextMenu<FolderNode>();
    const [query, setQuery] = useState("");
    const field = useRef<HTMLInputElement>(null);

    const matching = filtered(decks, query);
    const sharedMatching = shared.filter((entry) => filtered([entry.overview], query).length > 0);
    const searching = query.trim() !== "";
    const tree = folderTree(folders, decks);
    const unfiled = decks.filter((overview) => overview.deck.folder == null);
    const node = flattenTree(tree).find((entry) => entry.folder.uuid === wantedFolder) ?? null;
    const current = node?.folder.uuid ?? (wantedFolder === UNFILED ? UNFILED : null);
    const atTop = current === null;
    const arranged = folders.some((folder) => folder.kind !== "Archive");
    const inside = atTop
        ? tree.filter((entry) => entry.folder.kind !== "Archive" || entry.decks.length > 0)
        : (node?.children ?? []);
    const here = node === null ? unfiled : node.decks;
    const customFolder = node !== null && node.folder.kind !== "Archive" ? node.folder.uuid : null;
    const selectedDeck = (searching ? matching : here).find((overview) => overview.deck.uuid === selected) ?? null;
    const cards = decks.reduce((sum, overview) => sum + overview.cards, 0);
    const value = decks.reduce((sum, overview) => sum + overview.price_eur_cents, 0);

    useShortcuts(
        {
            "mod+f": () => {
                field.current?.focus();
                field.current?.select();
            },
            a: () => setDialog({ deck: null }),
            e: () => {
                if (selectedDeck !== null) setDialog({ deck: selectedDeck });
            },
            s: () => {
                if (selectedDeck !== null) setSharing(selectedDeck);
            },
            delete: () => {
                if (selectedDeck !== null) setConfirming(selectedDeck);
            },
        },
        dialog === null &&
            sharing === null &&
            confirming === null &&
            leaving === null &&
            folderForm === null &&
            deletingFolder === null &&
            !shortcutHelpOpen,
    );

    /**
     * Re-runs the loader after a write
     *
     * @returns a promise resolving once the loader has finished
     */
    const refresh = () => router.invalidate();

    /**
     * Files a deck onto another shelf, or takes it off every one of them
     *
     * @param overview the deck to move
     * @param folder the folder it goes into, `null` for none
     */
    async function move(overview: DeckOverviewResponse, folder: string | null) {
        if ((overview.deck.folder ?? null) === folder) return;
        await Api.decks.setFolder(overview.deck.uuid, folder);
        notify.success(t("toast.deck-moved"));
        await refresh();
    }

    /**
     * Moves what was dropped on a folder into it
     *
     * @param item the deck or folder that was dragged
     * @param into the folder it was dropped on, `null` for none
     */
    async function drop(item: Dragged, into: string | null) {
        if (item.kind === "folder") {
            await Api.folders.setParent(item.uuid, into);
            notify.success(t("toast.folder-moved"));
        } else {
            await Api.decks.setFolder(item.uuid, into);
            notify.success(t("toast.deck-moved"));
        }
        await refresh();
    }

    const drag = useFolderDrag(folders, (item, into) => void drop(item, into));

    /**
     * Steps out of a folder that was just deleted and re-reads the list
     *
     * @param folder the folder that is gone
     */
    async function leaveDeleted(folder: DeckFolderResponse) {
        if (current === folder.uuid) {
            await navigate({ to: "/decks", search: { folder: folder.parent ?? undefined }, replace: true });
        }
        await refresh();
    }

    /**
     * What one folder can be told from its menu
     *
     * @param opened the folder the menu was opened on
     *
     * @returns the lines
     */
    function folderSections(opened: FolderNode): Array<ContextMenuSection> {
        const folder = opened.folder;
        return [
            {
                key: "folder",
                items: [
                    {
                        key: "create",
                        label: t("button.create-subfolder"),
                        icon: <FolderPlusIcon />,
                        onSelect: () => setFolderForm({ folder: null, parent: folder.uuid }),
                    },
                    {
                        key: "edit",
                        label: t("button.edit-folder"),
                        icon: <PencilSquareIcon />,
                        onSelect: () => setFolderForm({ folder, parent: folder.parent ?? null }),
                    },
                ],
            },
            {
                key: "delete",
                items: [
                    {
                        key: "delete",
                        label: t("button.delete-folder"),
                        icon: <TrashIcon />,
                        tone: "danger",
                        onSelect: () => setDeletingFolder(folder),
                    },
                ],
            },
        ];
    }

    /**
     * Who shared a deck and what they let the reader do
     *
     * @param entry the shared deck
     *
     * @returns the line under its numbers
     */
    function byline(entry: SharedWithMeDeckResponse): string {
        const level = entry.level === "Editor" ? t("label.collaborator-editor") : t("label.collaborator-viewer");
        return `${t("label.shared-by", { owner: entry.owner_username })} · ${level}`;
    }

    /**
     * What one deck can be told from its menu
     *
     * @param overview the deck the menu was opened on
     *
     * @returns the lines, in the order the shortcuts are learnt
     */
    function sectionsFor(overview: DeckOverviewResponse): Array<ContextMenuSection> {
        if (overview.deck.role !== "Owner") {
            return [
                {
                    key: "deck",
                    items: [
                        {
                            key: "open",
                            label: t("button.open-deck"),
                            icon: <ArrowTopRightOnSquareIcon />,
                            onSelect: () =>
                                void navigate({
                                    to: deckCardsRoute(overview.deck.role),
                                    params: { deckUuid: overview.deck.uuid },
                                }),
                        },
                    ],
                },
                {
                    key: "leave",
                    items: [
                        {
                            key: "leave",
                            label: t("button.leave-deck"),
                            icon: <ArrowRightStartOnRectangleIcon />,
                            tone: "danger",
                            onSelect: () => setLeaving(overview),
                        },
                    ],
                },
            ];
        }
        return [
            {
                key: "deck",
                items: [
                    {
                        key: "open",
                        label: t("button.open-deck"),
                        icon: <ArrowTopRightOnSquareIcon />,
                        onSelect: () =>
                            void navigate({
                                to: "/decks/$deckUuid/cards",
                                params: { deckUuid: overview.deck.uuid },
                            }),
                    },
                    {
                        key: "proxies",
                        label: t("button.print-proxies"),
                        icon: <PrinterIcon />,
                        onSelect: () =>
                            void navigate({
                                to: "/game-utils/proxy-printer",
                                search: { deck: overview.deck.uuid },
                            }),
                    },
                    {
                        key: "mpcfill",
                        label: t("button.order-mpc-fill"),
                        icon: <CubeIcon />,
                        onSelect: () =>
                            void navigate({
                                to: "/game-utils/mpc-fill",
                                search: { deck: overview.deck.uuid },
                            }),
                    },
                    {
                        key: "share",
                        label: tg("button.share-ellipsis"),
                        icon: <ShareIcon />,
                        shortcut: "S",
                        onSelect: () => setSharing(overview),
                    },
                    {
                        key: "edit",
                        label: t("button.edit-deck"),
                        icon: <PencilSquareIcon />,
                        shortcut: "E",
                        onSelect: () => setDialog({ deck: overview }),
                    },
                ],
            },
            {
                key: "folder",
                heading: t("label.move-to-folder"),
                items: [
                    ...folderOptions(folders, t("label.folder-archive"))
                        .filter(({ folder }) => folder.uuid !== overview.deck.folder)
                        .map(({ folder, label }) => ({
                            key: folder.uuid,
                            label,
                            icon: <FolderIcon />,
                            onSelect: () => void move(overview, folder.uuid),
                        })),
                    ...(overview.deck.folder == null
                        ? []
                        : [
                              {
                                  key: "none",
                                  label: t("label.folder-none"),
                                  icon: <FolderMinusIcon />,
                                  onSelect: () => void move(overview, null),
                              },
                          ]),
                ],
            },
            {
                key: "delete",
                items: [
                    {
                        key: "delete",
                        label: t("button.delete-deck"),
                        icon: <TrashIcon />,
                        tone: "danger",
                        onSelect: () => setConfirming(overview),
                    },
                ],
            },
        ];
    }

    /**
     * Draws decks lying in one place
     *
     * @param shown the decks
     * @param faded whether they were put away
     *
     * @returns the decks by format
     */
    const groups = (shown: Array<DeckOverviewResponse>, faded: boolean) => (
        <DeckFormatGroups
            decks={shown}
            formats={formats}
            faded={faded}
            selected={selected}
            onSelect={setSelected}
            onMenu={menu.openAt}
            drag={drag}
        />
    );

    return (
        <RequireAccount>
            <div className={"flex flex-col gap-6"}>
                <div className={"flex flex-wrap items-start justify-between gap-3"}>
                    <div className={"flex flex-col gap-2"}>
                        <Heading>{t("heading.decks")}</Heading>
                        {decks.length === 0 ? (
                            <Text>{t("description.decks")}</Text>
                        ) : (
                            <Text className={"flex flex-wrap items-center gap-x-2 gap-y-1"}>
                                <span>{t("label.deck-count", { count: decks.length })}</span>
                                <span aria-hidden={true}>·</span>
                                <span className={"tabular-nums"}>{t("label.deck-size", { cards })}</span>
                                {value > 0 && (
                                    <>
                                        <span aria-hidden={true}>·</span>
                                        <span className={"tabular-nums"}>{formatCurrency(value / 100)}</span>
                                    </>
                                )}
                            </Text>
                        )}
                    </div>
                    <div className={"flex flex-wrap items-center gap-2"}>
                        <Button outline={true} onClick={() => setFolderForm({ folder: null, parent: customFolder })}>
                            <FolderPlusIcon />
                            {t("button.create-folder")}
                        </Button>
                        <Button outline={true} href={"/dating"}>
                            <FireIcon />
                            {t("button.dating")}
                        </Button>
                        <PrimaryButton onClick={() => setDialog({ deck: null })}>
                            {t("button.create-deck")}
                        </PrimaryButton>
                    </div>
                </div>

                {(decks.length > 0 || shared.length > 0) && (
                    <div className={"max-w-sm"}>
                        <InputGroup>
                            <MagnifyingGlassIcon />
                            <Input
                                ref={field}
                                value={query}
                                aria-label={t("label.search-decks")}
                                placeholder={t("label.search-decks")}
                                onChange={(event) => setQuery(event.target.value)}
                                onKeyDown={(event) => {
                                    if (event.key === "Escape") setQuery("");
                                }}
                            />
                        </InputGroup>
                    </div>
                )}

                <div className={"flex items-start gap-8"}>
                    {arranged && (
                        <aside
                            className={
                                "sticky top-4 hidden max-h-[calc(100dvh-2rem)] w-64 shrink-0 overflow-y-auto lg:block"
                            }
                        >
                            <DeckFolderTree
                                accountUuid={account?.uuid ?? null}
                                tree={tree}
                                total={decks.length}
                                unfiled={unfiled.length}
                                current={searching ? null : current}
                                currentPath={node?.path.map((folder) => folder.uuid) ?? []}
                                onPick={() => setQuery("")}
                                onMenu={folderMenu.openAt}
                                drag={drag}
                            />
                        </aside>
                    )}

                    <div className={"flex min-w-0 flex-1 flex-col gap-6"}>
                        {searching ? (
                            matching.length === 0 && sharedMatching.length === 0 ? (
                                <EmptyState
                                    icon={<MagnifyingGlassIcon />}
                                    title={t("heading.no-decks-found")}
                                    description={t("description.no-decks-found")}
                                />
                            ) : (
                                byFolder(matching, folders).map((section) => (
                                    <section
                                        key={section.node?.folder.uuid ?? UNFILED}
                                        className={"flex flex-col gap-4"}
                                    >
                                        <DeckSectionHeading
                                            title={
                                                section.node === null
                                                    ? t("heading.unfiled-decks")
                                                    : pathLabel(section.node, t("label.folder-archive"))
                                            }
                                            count={section.decks.length}
                                        />
                                        {groups(section.decks, section.node?.folder.kind === "Archive")}
                                    </section>
                                ))
                            )
                        ) : (
                            <>
                                {!atTop && <DeckFolderPath node={node} onMenu={folderMenu.openAt} drag={drag} />}
                                {inside.length > 0 && (
                                    <ul className={"grid grid-cols-1 gap-4 sm:grid-cols-2 2xl:grid-cols-3"}>
                                        {inside.map((entry) => (
                                            <DeckFolderTile
                                                key={entry.folder.uuid}
                                                node={entry}
                                                onMenu={folderMenu.openAt}
                                                drag={drag}
                                            />
                                        ))}
                                    </ul>
                                )}
                                {atTop && decks.length === 0 ? (
                                    <EmptyState
                                        icon={<RectangleStackIcon />}
                                        title={t("heading.no-decks")}
                                        description={t("description.no-decks")}
                                    />
                                ) : (
                                    atTop &&
                                    inside.length > 0 &&
                                    here.length > 0 && (
                                        <DeckSectionHeading title={t("heading.unfiled-decks")} count={here.length} />
                                    )
                                )}
                                {!atTop && inside.length === 0 && here.length === 0 && (
                                    <Text>{t("description.folder-empty")}</Text>
                                )}
                                {groups(here, node?.folder.kind === "Archive")}
                            </>
                        )}

                        {sharedMatching.length > 0 && (atTop || searching) && (
                            <section className={"flex flex-col gap-4"}>
                                <DeckSectionHeading title={t("heading.shared-with-me")} count={sharedMatching.length} />
                                <ul className={"grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4"}>
                                    {sharedMatching.map((entry) => (
                                        <DeckTile
                                            key={entry.overview.deck.uuid}
                                            overview={entry.overview}
                                            rules={formats.find((rules) => rules.slug === entry.overview.deck.format)}
                                            onMenu={menu.openAt}
                                            byline={byline(entry)}
                                        />
                                    ))}
                                </ul>
                            </section>
                        )}
                    </div>
                </div>

                <ContextMenu
                    title={folderMenu.open?.item.folder.name}
                    at={folderMenu.open?.at ?? null}
                    sections={folderMenu.open === null ? [] : folderSections(folderMenu.open.item)}
                    onClose={folderMenu.close}
                />

                <ContextMenu
                    title={menu.open?.item.deck.name}
                    at={menu.open?.at ?? null}
                    sections={menu.open === null ? [] : sectionsFor(menu.open.item)}
                    onClose={menu.close}
                />

                <DeckDialog
                    open={dialog !== null}
                    deck={dialog?.deck?.deck ?? null}
                    formats={formats}
                    folders={folders}
                    startFolder={customFolder}
                    onClose={() => setDialog(null)}
                    onSaved={(created) => {
                        setDialog(null);
                        notify.success(created !== null ? t("toast.deck-created") : t("toast.deck-updated"));
                        if (created !== null) {
                            void navigate({ to: "/decks/$deckUuid/cards", params: { deckUuid: created.uuid } });
                            return;
                        }
                        void refresh();
                    }}
                />

                <ShareDialog
                    subject={
                        sharing === null
                            ? null
                            : {
                                  kind: "decks",
                                  uuid: sharing.deck.uuid,
                                  visibility: sharing.deck.visibility,
                                  shareToken: sharing.deck.share_token ?? null,
                                  owner: true,
                              }
                    }
                    linkDescription={t("description.share-link")}
                    onClose={() => setSharing(null)}
                    onChanged={refresh}
                />

                <DeckDeleteDialog
                    deck={confirming === null ? null : { uuid: confirming.deck.uuid, name: confirming.deck.name }}
                    onClose={() => setConfirming(null)}
                    onDeleted={refresh}
                />

                <DeckFolderFormDialog
                    target={folderForm}
                    folders={folders}
                    onClose={() => setFolderForm(null)}
                    onSaved={refresh}
                />

                <DeckFolderDeleteDialog
                    folder={deletingFolder}
                    onClose={() => setDeletingFolder(null)}
                    onDeleted={leaveDeleted}
                />

                <DeckLeaveDialog
                    deck={leaving === null ? null : { uuid: leaving.deck.uuid, name: leaving.deck.name }}
                    onClose={() => setLeaving(null)}
                    onLeft={refresh}
                />

                <DeckDissolveDialog
                    deck={dissolving === null ? null : { uuid: dissolving.deck.uuid, name: dissolving.deck.name }}
                    onClose={() => setDissolving(null)}
                    onDissolved={refresh}
                />
            </div>
        </RequireAccount>
    );
}

/**
 * The decks whose name or commander answers to what was typed
 *
 * @param decks every deck
 * @param query what was typed
 *
 * @returns the ones that match, all of them for an empty field
 */
function filtered(decks: Array<DeckOverviewResponse>, query: string): Array<DeckOverviewResponse> {
    const wanted = query.trim().toLowerCase();
    if (wanted === "") return decks;

    return decks.filter(
        (overview) =>
            overview.deck.name.toLowerCase().includes(wanted) ||
            overview.commanders.some((commander) => commander.name.toLowerCase().includes(wanted)),
    );
}
