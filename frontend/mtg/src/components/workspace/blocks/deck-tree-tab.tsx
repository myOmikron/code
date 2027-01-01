import { ArchiveBoxIcon, FolderIcon, UserGroupIcon } from "@heroicons/react/16/solid";
import { useQuery } from "@tanstack/react-query";
import { Input, Skeleton } from "components";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { CreateDeckButton } from "src/components/workspace/deck/create-deck-button";
import { DeckTreeFolder } from "src/components/workspace/deck-tree-folder";
import { DeckTreeRow } from "src/components/workspace/deck-tree-row";
import { TabScroll } from "src/components/workspace/tab-scroll";
import { useKnownDecks } from "src/components/workspace/use-known-decks";
import { useTabView, useWorkspace } from "src/context/workspace-context";
import { useFolderCollapse } from "src/utils/deck-folder-collapse";
import { folderTree } from "src/utils/deck-folders";
import type { FolderNode } from "src/utils/deck-folders";
import { deckFoldersQuery } from "src/workspace/queries";
import type { KnownDeck } from "src/workspace/known-decks";

/** What folds the decks others share */
const SHARED = "workspace:shared";

/**
 * Every deck in its folder. A single click opens a preview, a double click keeps it.
 *
 * @returns the view
 */
export function DeckTreeTab() {
    const [t] = useTranslation("workspace");
    const { account } = useWorkspace();
    const decks = useKnownDecks();
    const folders = useQuery(deckFoldersQuery).data;
    const { collapsed, toggle } = useFolderCollapse(account.uuid);
    const [query, setQuery] = useTabView("query", "");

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
            folderTree(
                folders ?? [],
                shown.filter((deck) => deck.owner === null).map((deck) => deck.overview),
            ),
        [folders, shown],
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

    const row = (deck: KnownDeck, depth: number) => <DeckTreeRow key={deck.uuid} deck={deck} depth={depth} />;
    const folder = (node: FolderNode, depth: number) => {
        const { uuid, kind, name } = node.folder;
        if (wanted !== "" && node.allDecks.length === 0) return null;
        const archive = kind === "Archive";
        return (
            <DeckTreeFolder
                key={uuid}
                label={archive ? t("label.archive") : name}
                icon={archive ? ArchiveBoxIcon : FolderIcon}
                count={node.allDecks.length}
                depth={depth}
                open={isOpen(uuid)}
                onToggle={() => toggle(uuid)}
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
                <CreateDeckButton folders={folders} />
            </div>
            <TabScroll className={"flex-1"}>
                <ul className={"flex flex-col px-1 pb-4"}>
                    {tree.filter((node) => !isArchive(node)).map((node) => folder(node, 0))}
                    {loose.map((deck) => row(deck, 0))}
                    {shared.length > 0 && (
                        <DeckTreeFolder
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
        </div>
    );
}
