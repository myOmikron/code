import { GlobeAltIcon, LinkIcon } from "@heroicons/react/16/solid";
import { useTranslation } from "react-i18next";
import type { CollectionOverviewResponse, Visibility } from "src/api/generated";
import { CollectionMarker } from "src/components/collection-marker";
import type { MenuAt } from "src/components/context-menu";
import { ExplorerRow } from "src/components/workspace/explorer/explorer-row";
import { useCollectionTarget } from "src/components/workspace/use-card-drop";
import { useOpenPlace, useWorkspaceState } from "src/context/workspace-context";
import type { DragSource } from "src/utils/folder-drag";
import { formatCurrency } from "src/utils/format";
import { collectionPlace } from "src/workspace/collection/collection-place";

/** The properties for {@link CollectionRow} */
export type CollectionRowProps = {
    /** The collection and what was counted in it */
    overview: CollectionOverviewResponse;
    /** How deep it lies */
    depth: number;
    /** Opens its menu at a point */
    onMenu: (overview: CollectionOverviewResponse, at: MenuAt) => void;
    /** Lets it be dragged into a folder */
    drag?: DragSource;
    /** Whether it is being dragged */
    dragged?: boolean;
};

/**
 * One collection in the Explorer: a click opens a preview of its cards, a double click keeps it.
 * Takes cards that are dropped on it.
 *
 * @returns the row
 */
export function CollectionRow({ overview, depth, onMenu, drag, dragged }: CollectionRowProps) {
    const [t] = useTranslation("collection");
    const openPlace = useOpenPlace();
    const { collection, cards, price_eur_cents: value } = overview;
    const { uuid, name, description, color, icon, visibility } = collection;
    const active = useWorkspaceState((state) => state.actives.collection?.id === uuid);
    const target = useCollectionTarget(collection);
    const heading = value > 0 ? `${name} · ${formatCurrency(value / 100)}` : name;

    return (
        <ExplorerRow
            id={uuid}
            name={name}
            title={description === "" ? heading : `${heading}\n${description}`}
            icon={<CollectionMarker color={color} icon={icon} size={"sm"} />}
            href={`/collections/${uuid}/cards`}
            onOpen={(keep) => openPlace(collectionPlace(uuid), { preview: !keep, info: { name } })}
            onMenu={(at) => onMenu(overview, at)}
            menuLabel={t("button.collection-actions")}
            depth={depth}
            active={active}
            marks={<SharingMark visibility={visibility} />}
            count={cards}
            cards={target}
            drag={drag}
            dragged={dragged}
        />
    );
}

/** The properties for {@link SharingMark} */
type SharingMarkProps = {
    /** Who can see the collection */
    visibility: Visibility;
};

/**
 * Says that others can see a collection
 *
 * @returns the mark, nothing for a private one
 */
function SharingMark({ visibility }: SharingMarkProps) {
    const [t] = useTranslation("collection");
    if (visibility === "Private") return null;
    const label = visibility === "Public" ? t("label.visibility-public") : t("label.visibility-unlisted");
    const Icon = visibility === "Public" ? GlobeAltIcon : LinkIcon;
    return (
        <span role={"img"} aria-label={label} title={label} className={"shrink-0 opacity-60"}>
            <Icon className={"size-3.5"} />
        </span>
    );
}
