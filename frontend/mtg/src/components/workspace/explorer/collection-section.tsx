import { FolderIcon } from "@heroicons/react/16/solid";
import { FolderPlusIcon } from "@heroicons/react/20/solid";
import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import type { CollectionFolderResponse, CollectionOverviewResponse } from "src/api/generated";
import { useContextMenu } from "src/components/context-menu";
import { CollectionMenus, useCollectionSectionDialogs } from "src/components/workspace/explorer/collection-menus";
import { CollectionRow } from "src/components/workspace/explorer/collection-row";
import { useExplorer } from "src/components/workspace/explorer/explorer-context";
import type { RowActions } from "src/components/workspace/explorer/explorer-context";
import { ExplorerFolder } from "src/components/workspace/explorer/explorer-folder";
import { SectionButton } from "src/components/workspace/explorer/section-button";
import { SectionFrame } from "src/components/workspace/explorer/section-frame";
import { useSectionDrag } from "src/components/workspace/explorer/use-section-drag";
import { useMoveIntoCollectionFolder } from "src/components/workspace/use-move-into-collection-folder";
import { useOpenPlace } from "src/context/workspace-context";
import { formatCurrency } from "src/utils/format";
import { collectionPlace } from "src/workspace/collection/collection-place";
import {
    collectionFoldersQuery,
    collectionTotalsQuery,
    collectionsQuery,
} from "src/workspace/collection/collection-queries";
import { collectionList } from "src/workspace/explorer/collection-list";
import type { CollectionNode } from "src/workspace/explorer/collection-list";

/** What stands in for a list that is not read yet */
const NONE: Array<never> = [];

/**
 * The reader's collections in the Explorer, in their folders. Collections and folders can be dragged
 * into folders, each has a menu, and cards can be dropped on a collection. The heading says what all
 * of them are worth, and does without that where it could not be read.
 *
 * @returns the section
 */
export function CollectionSection() {
    const [t] = useTranslation("collection");
    const [tg] = useTranslation();
    const { search, isOpen, toggle } = useExplorer();
    const openPlace = useOpenPlace();
    const read = useQuery(collectionsQuery);
    const folderRead = useQuery(collectionFoldersQuery);
    const value = useQuery(collectionTotalsQuery).data?.price_eur_cents ?? 0;
    const collections: Array<CollectionOverviewResponse> = read.data ?? NONE;
    const folders: Array<CollectionFolderResponse> = folderRead.data ?? NONE;
    const list = useMemo(() => collectionList(collections, folders, search), [collections, folders, search]);

    const dialogs = useCollectionSectionDialogs();
    const menu = useContextMenu<CollectionOverviewResponse>();
    const folderMenu = useContextMenu<CollectionFolderResponse>();
    const moveInto = useMoveIntoCollectionFolder();
    const drag = useSectionDrag("collections", "collection", folders, (item, into) => void moveInto(item, into));

    const actionsOf = (row: string): RowActions => {
        const found = collections.find(({ collection }) => collection.uuid === row);
        if (found === undefined) {
            const folder = folders.find(({ uuid }) => uuid === row);
            if (folder === undefined) return {};
            return {
                open: () => toggle(row),
                edit: () => dialogs.folders.edit(folder),
                remove: () => dialogs.folders.remove(folder),
            };
        }
        const { uuid, name } = found.collection;
        return {
            open: () => openPlace(collectionPlace(uuid), { info: { name } }),
            edit: () => dialogs.ask("edit", uuid),
            share: () => dialogs.ask("share", uuid),
            remove: () => dialogs.ask("delete", uuid),
        };
    };

    const row = (overview: CollectionOverviewResponse, depth: number) => {
        const { uuid, name, folder: from = null } = overview.collection;
        return (
            <CollectionRow
                key={uuid}
                overview={overview}
                depth={depth}
                onMenu={menu.openAt}
                drag={drag.source({ kind: "collection", uuid, from }, name)}
                dragged={drag.isDragged(uuid)}
            />
        );
    };
    const folder = (node: CollectionNode, depth: number) => {
        const { uuid, name, parent = null } = node.folder;
        return (
            <ExplorerFolder
                key={uuid}
                id={uuid}
                label={name}
                icon={FolderIcon}
                count={node.allEntries.length}
                depth={depth}
                open={isOpen(uuid)}
                onToggle={() => toggle(uuid)}
                onMenu={(at) => folderMenu.openAt(node.folder, at)}
                drag={drag.source({ kind: "folder", uuid, from: parent }, name)}
                dragged={drag.isDragged(uuid)}
                over={drag.isOver(uuid)}
            >
                {node.children.map((child) => folder(child, depth + 1))}
                {node.entries.map((overview) => row(overview, depth + 1))}
            </ExplorerFolder>
        );
    };

    return (
        <>
            <SectionFrame
                id={"collections"}
                label={t("heading.section-collections")}
                info={value > 0 && collections.length > 0 ? formatCurrency(value / 100) : undefined}
                create={{ label: t("button.create-collection"), run: dialogs.create }}
                buttons={
                    <SectionButton
                        icon={FolderPlusIcon}
                        label={tg("button.create-folder")}
                        onClick={() => dialogs.folders.create(null)}
                    />
                }
                reads={[read, folderRead]}
                hits={list.hits}
                hint={t("description.no-collections")}
                actionsOf={actionsOf}
                busy={dialogs.open || menu.open !== null || folderMenu.open !== null}
                target={drag.target}
                footer={drag.footer}
            >
                {list.folders.map((node) => folder(node, 0))}
                {list.loose.map((overview) => row(overview, 0))}
            </SectionFrame>
            <CollectionMenus
                collections={collections}
                folders={folders}
                menu={menu}
                folderMenu={folderMenu}
                dialogs={dialogs}
            />
        </>
    );
}
