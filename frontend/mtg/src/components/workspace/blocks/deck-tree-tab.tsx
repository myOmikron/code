import { ArchiveBoxIcon, FolderIcon, UserGroupIcon } from "@heroicons/react/16/solid";
import { useQuery } from "@tanstack/react-query";
import { Input, Skeleton } from "components";
import { useEffect, useMemo } from "react";
import type { DragEvent } from "react";
import { useTranslation } from "react-i18next";
import type { DeckFolderResponse } from "src/api/generated";
import { useContextMenu } from "src/components/context-menu";
import { CreateFolderButton } from "src/components/workspace/create-folder-button";
import { CreateDeckButton } from "src/components/workspace/deck/create-deck-button";
import { DeckTreeFolder } from "src/components/workspace/deck-tree-folder";
import { DeckTreeMenus } from "src/components/workspace/deck-tree-menus";
import { DeckTreeRow } from "src/components/workspace/deck-tree-row";
import { DeckTreeTop } from "src/components/workspace/deck-tree-top";
import { TabScroll } from "src/components/workspace/tab-scroll";
import { useKnownDecks } from "src/components/workspace/use-known-decks";
import { useMoveIntoFolder } from "src/components/workspace/use-move-into-folder";
import { useTabView, useWorkspace } from "src/context/workspace-context";
import { useFolderCollapse } from "src/utils/deck-folder-collapse";
import { useFolderDrag } from "src/utils/deck-folder-drag";
import { folderTree } from "src/utils/deck-folders";
import type { FolderNode, FolderPlace } from "src/utils/deck-folders";
import { searchedTree } from "src/utils/folders";
import { deckFoldersQuery } from "src/workspace/queries";
import type { KnownDeck } from "src/workspace/known-decks";

/** What folds the decks others share */
const SHARED = "workspace:shared";

/** How long something is held over a folded folder before it opens, in ms */
const OPEN_DELAY = 600;

/**
 * Where in the tree something is held
 *
 * @param event the drag over the tree
 *
 * @returns the innermost folder there, `null` outside of all, `undefined` among the decks of others
 */
function placeAt(event: DragEvent<HTMLElement>): FolderPlace | undefined {
    if (!(event.target instanceof Element)) return undefined;
    const folder = event.target.closest<HTMLElement>("[data-folder]")?.dataset.folder ?? null;
    return folder === SHARED ? undefined : folder;
}

/**
 * Every deck in its folder. A single click opens a preview, a double click keeps it. Decks and
 * folders can be dragged into folders, and each has a menu.
 *
 * @returns the view
 */
export function DeckTreeTab() {
    const [t] = useTranslation("workspace");
    const { account } = useWorkspace();
    const decks = useKnownDecks();
    const folders = useQuery(deckFoldersQuery).data;
    const { collapsed, toggle, reveal } = useFolderCollapse(account.uuid);
    const [query, setQuery] = useTabView("query", "");
    const deckMenu = useContextMenu<KnownDeck>();
    const folderMenu = useContextMenu<DeckFolderResponse>();
    const moveInto = useMoveIntoFolder();
    const drag = useFolderDrag(folders ?? [], (item, into) => void moveInto(item, into));

    const hovered = folders?.find(({ uuid }) => drag.isOver(uuid) && collapsed(uuid))?.uuid;
    useEffect(() => {
        if (hovered === undefined) return;
        const timer = setTimeout(() => reveal([hovered]), OPEN_DELAY);
        return () => clearTimeout(timer);
    }, [hovered, reveal]);

    const wanted = query.trim().toLowerCase();
    const shown = useMemo(
        () => (decks ?? []).filter((deck) => deck.name.toLowerCase().includes(wanted)),
        [decks, wanted],
    );
    const byUuid = useMemo(() => new Map(shown.map((deck) => [deck.uuid, deck])), [shown]);
    const own = shown.filter((deck) => deck.owner === null);
    const shared = shown.filter((deck) => deck.owner !== null);
    const tree = useMemo(
        () =>
            searchedTree(
                folderTree(
                    folders ?? [],
                    shown.filter((deck) => deck.owner === null).map((deck) => deck.overview),
                ),
                wanted !== "",
            ),
        [folders, shown, wanted],
    );

    if (decks === null || folders === undefined) {
        return (
            <div className={"flex flex-col gap-3 p-4"} aria-busy={true}>
                <Skeleton variant={"text"} />
                <Skeleton variant={"text"} width={"70%"} />
                <Skeleton variant={"text"} width={"85%"} />
            </div>
        );
    }

    const known = new Set(folders.map((folder) => folder.uuid));
    const loose = own.filter(({ overview }) => overview.deck.folder == null || !known.has(overview.deck.folder));
    const isOpen = (key: string) => wanted !== "" || !collapsed(key);

    const row = (deck: KnownDeck, depth: number) => (
        <DeckTreeRow
            key={deck.uuid}
            deck={deck}
            depth={depth}
            onMenu={deckMenu.openAt}
            drag={
                deck.owner === null
                    ? drag.source({ kind: "deck", uuid: deck.uuid, from: deck.overview.deck.folder ?? null }, deck.name)
                    : undefined
            }
            dragged={drag.isDragged(deck.uuid)}
        />
    );
    const folder = (node: FolderNode, depth: number) => {
        const { uuid, kind, name } = node.folder;
        const archive = kind === "Archive";
        return (
            <DeckTreeFolder
                key={uuid}
                id={uuid}
                label={archive ? t("label.archive") : name}
                icon={archive ? ArchiveBoxIcon : FolderIcon}
                count={node.allDecks.length}
                depth={depth}
                open={isOpen(uuid)}
                onToggle={() => toggle(uuid)}
                onMenu={archive ? undefined : (at) => folderMenu.openAt(node.folder, at)}
                drag={
                    archive ? undefined : drag.source({ kind: "folder", uuid, from: node.folder.parent ?? null }, name)
                }
                dragged={drag.isDragged(uuid)}
                over={drag.isOver(uuid)}
            >
                {node.children.map((child) => folder(child, depth + 1))}
                {node.decks.map((overview) => row(byUuid.get(overview.deck.uuid)!, depth + 1))}
            </DeckTreeFolder>
        );
    };
    const isArchive = (node: FolderNode) => node.folder.kind === "Archive";

    return (
        <div className={"flex h-full flex-col"}>
            <div className={"flex items-center gap-2 p-2"}>
                <Input
                    type={"search"}
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    aria-label={t("label.search-decks")}
                    placeholder={t("label.search-decks")}
                />
                <CreateFolderButton folders={folders} />
                <CreateDeckButton folders={folders} />
            </div>
            <div {...drag.target(placeAt)} className={"flex min-h-0 flex-1 flex-col"}>
                <TabScroll className={"flex-1"}>
                    <ul className={"flex flex-col px-1 pb-4"}>
                        {tree.filter((node) => !isArchive(node)).map((node) => folder(node, 0))}
                        {loose.map((deck) => row(deck, 0))}
                        {shared.length > 0 && (
                            <DeckTreeFolder
                                id={SHARED}
                                label={t("heading.shared-decks")}
                                icon={UserGroupIcon}
                                count={shared.length}
                                depth={0}
                                open={isOpen(SHARED)}
                                onToggle={() => toggle(SHARED)}
                            >
                                {shared.map((deck) => row(deck, 1))}
                            </DeckTreeFolder>
                        )}
                        {tree.filter(isArchive).map((node) => folder(node, 0))}
                    </ul>
                    {shown.length === 0 && (
                        <p className={"px-4 text-sm text-zinc-500 dark:text-zinc-400"}>
                            {decks.length === 0 ? t("label.no-decks") : t("label.no-commands")}
                        </p>
                    )}
                </TabScroll>
                {drag.dragged !== null && drag.dragged.from !== null && (
                    <DeckTreeTop kind={drag.dragged.kind} over={drag.isOver(null)} />
                )}
            </div>
            <DeckTreeMenus decks={decks} folders={folders} deckMenu={deckMenu} folderMenu={folderMenu} />
        </div>
    );
}
