import { ArchiveBoxIcon, FolderIcon, UserGroupIcon } from "@heroicons/react/16/solid";
import { FolderPlusIcon } from "@heroicons/react/20/solid";
import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import type { DeckFolderResponse } from "src/api/generated";
import { useContextMenu } from "src/components/context-menu";
import { DeckMenus, useDeckDialogs } from "src/components/workspace/explorer/deck-menus";
import { DeckRow } from "src/components/workspace/explorer/deck-row";
import { useExplorer } from "src/components/workspace/explorer/explorer-context";
import type { RowActions } from "src/components/workspace/explorer/explorer-context";
import { ExplorerFolder } from "src/components/workspace/explorer/explorer-folder";
import { SectionButton } from "src/components/workspace/explorer/section-button";
import { SectionFrame } from "src/components/workspace/explorer/section-frame";
import { useSectionDrag } from "src/components/workspace/explorer/use-section-drag";
import { useMoveIntoDeckFolder } from "src/components/workspace/use-move-into-deck-folder";
import { useOpenPlace } from "src/context/workspace-context";
import { deckRights } from "src/utils/deck-rights";
import { deckPlace } from "src/workspace/deck-place";
import { deckList } from "src/workspace/explorer/deck-list";
import type { DeckNode } from "src/workspace/explorer/deck-list";
import { knownDecks } from "src/workspace/known-decks";
import type { KnownDeck } from "src/workspace/known-decks";
import { deckFoldersQuery, formatsQuery, ownDecksQuery, sharedDecksQuery } from "src/workspace/queries";

/** What folds the decks others share */
const SHARED = "workspace:shared";

/** What stands in for a list that is not read yet */
const NONE: Array<never> = [];

/**
 * The decks in the Explorer: the reader's own in their folders, those others share with them, and the
 * Archive. Decks and folders can be dragged into folders, and each has a menu.
 *
 * @returns the section
 */
export function DeckSection() {
    const [t] = useTranslation("deck");
    const [tg] = useTranslation();
    const { search, isOpen, toggle } = useExplorer();
    const openPlace = useOpenPlace();
    const ownRead = useQuery(ownDecksQuery);
    const sharedRead = useQuery(sharedDecksQuery);
    const folderRead = useQuery(deckFoldersQuery);
    const formatsKnown = useQuery(formatsQuery).data !== undefined;
    const own = ownRead.data ?? NONE;
    const shared = sharedRead.data ?? NONE;
    const folders: Array<DeckFolderResponse> = folderRead.data ?? NONE;
    const decks = useMemo(() => knownDecks(own, shared), [own, shared]);
    const list = useMemo(() => deckList(decks, folders, search), [decks, folders, search]);

    const dialogs = useDeckDialogs();
    const deckMenu = useContextMenu<KnownDeck>();
    const folderMenu = useContextMenu<DeckFolderResponse>();
    const moveInto = useMoveIntoDeckFolder();
    const drag = useSectionDrag("decks", "deck", folders, (item, into) => void moveInto(item, into));

    const actionsOf = (row: string): RowActions => {
        const deck = decks.find(({ uuid }) => uuid === row);
        if (deck === undefined) {
            const folder = folders.find(({ uuid }) => uuid === row);
            const open = () => toggle(row);
            if (folder === undefined || folder.kind === "Archive") return { open };
            return {
                open,
                edit: () => dialogs.folders.edit(folder),
                remove: () => dialogs.folders.remove(folder),
            };
        }
        const { uuid, name, role } = deck;
        const { edit, owner } = deckRights(role);
        return {
            open: () => openPlace(deckPlace(uuid, role), { info: { name, role } }),
            edit: edit && formatsKnown ? () => dialogs.ask("edit", uuid) : undefined,
            share: owner ? () => dialogs.ask("share", uuid) : undefined,
            remove: owner ? () => dialogs.ask("delete", uuid) : undefined,
        };
    };

    const row = (deck: KnownDeck, depth: number) => (
        <DeckRow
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
    const folder = (node: DeckNode, depth: number) => {
        const { uuid, kind, name, parent = null } = node.folder;
        const archive = kind === "Archive";
        return (
            <ExplorerFolder
                key={uuid}
                id={uuid}
                label={archive ? tg("label.folder-archive") : name}
                icon={archive ? ArchiveBoxIcon : FolderIcon}
                count={node.allEntries.length}
                depth={depth}
                open={isOpen(uuid)}
                onToggle={() => toggle(uuid)}
                onMenu={archive ? undefined : (at) => folderMenu.openAt(node.folder, at)}
                drag={archive ? undefined : drag.source({ kind: "folder", uuid, from: parent }, name)}
                dragged={drag.isDragged(uuid)}
                over={drag.isOver(uuid)}
            >
                {node.children.map((child) => folder(child, depth + 1))}
                {node.entries.map((deck) => row(deck, depth + 1))}
            </ExplorerFolder>
        );
    };

    return (
        <>
            <SectionFrame
                id={"decks"}
                label={t("heading.section-decks")}
                create={{
                    label: t("button.create-deck"),
                    disabled: !formatsKnown,
                    run: () => dialogs.ask("create"),
                }}
                buttons={
                    <SectionButton
                        icon={FolderPlusIcon}
                        label={tg("button.create-folder")}
                        onClick={() => dialogs.folders.create(null)}
                    />
                }
                reads={[ownRead, sharedRead, folderRead]}
                hits={list.hits}
                hint={t("heading.no-decks")}
                actionsOf={actionsOf}
                busy={dialogs.open || deckMenu.open !== null || folderMenu.open !== null}
                target={drag.target}
                footer={drag.footer}
            >
                {list.folders.map((node) => folder(node, 0))}
                {list.loose.map((deck) => row(deck, 0))}
                {list.shared.length > 0 && (
                    <ExplorerFolder
                        id={SHARED}
                        label={t("heading.shared-with-me")}
                        icon={UserGroupIcon}
                        count={list.shared.length}
                        depth={0}
                        open={isOpen(SHARED)}
                        onToggle={() => toggle(SHARED)}
                    >
                        {list.shared.map((deck) => row(deck, 1))}
                    </ExplorerFolder>
                )}
                {list.archive.map((node) => folder(node, 0))}
            </SectionFrame>
            <DeckMenus decks={decks} folders={folders} deckMenu={deckMenu} folderMenu={folderMenu} dialogs={dialogs} />
        </>
    );
}
