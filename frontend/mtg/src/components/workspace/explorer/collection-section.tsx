import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import type { CollectionOverviewResponse } from "src/api/generated";
import { useContextMenu } from "src/components/context-menu";
import { CollectionMenus, useCollectionSectionDialogs } from "src/components/workspace/explorer/collection-menus";
import { CollectionRow } from "src/components/workspace/explorer/collection-row";
import { useExplorer } from "src/components/workspace/explorer/explorer-context";
import type { RowActions } from "src/components/workspace/explorer/explorer-context";
import { SectionFrame } from "src/components/workspace/explorer/section-frame";
import { useOpenPlace } from "src/context/workspace-context";
import { formatCurrency } from "src/utils/format";
import { collectionPlace } from "src/workspace/collection/collection-place";
import { collectionTotalsQuery, collectionsQuery } from "src/workspace/collection/collection-queries";
import { collectionList } from "src/workspace/explorer/collection-list";

/** What stands in for the list while it is not read yet */
const NONE: Array<never> = [];

/**
 * The reader's collections in the Explorer, each with a menu and a place to drop cards on. The heading
 * says what all of them are worth, and does without that where it could not be read.
 *
 * @returns the section
 */
export function CollectionSection() {
    const [t] = useTranslation("collection");
    const { search } = useExplorer();
    const openPlace = useOpenPlace();
    const read = useQuery(collectionsQuery);
    const value = useQuery(collectionTotalsQuery).data?.price_eur_cents ?? 0;
    const collections: Array<CollectionOverviewResponse> = read.data ?? NONE;
    const list = useMemo(() => collectionList(collections, search), [collections, search]);

    const dialogs = useCollectionSectionDialogs();
    const menu = useContextMenu<CollectionOverviewResponse>();

    const actionsOf = (row: string): RowActions => {
        const found = collections.find(({ collection }) => collection.uuid === row);
        if (found === undefined) return {};
        const { uuid, name } = found.collection;
        return {
            open: () => openPlace(collectionPlace(uuid), { info: { name } }),
            edit: () => dialogs.ask("edit", uuid),
            share: () => dialogs.ask("share", uuid),
            remove: () => dialogs.ask("delete", uuid),
        };
    };

    return (
        <>
            <SectionFrame
                id={"collections"}
                label={t("heading.section-collections")}
                info={value > 0 && collections.length > 0 ? formatCurrency(value / 100) : undefined}
                create={{ label: t("button.create-collection"), run: dialogs.create }}
                reads={[read]}
                hits={list.length}
                hint={t("description.no-collections")}
                actionsOf={actionsOf}
                busy={dialogs.open || menu.open !== null}
            >
                {list.map((overview) => (
                    <CollectionRow key={overview.collection.uuid} overview={overview} depth={0} onMenu={menu.openAt} />
                ))}
            </SectionFrame>
            <CollectionMenus collections={collections} menu={menu} dialogs={dialogs} />
        </>
    );
}
