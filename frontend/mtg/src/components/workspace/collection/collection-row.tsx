import { EllipsisHorizontalIcon, GlobeAltIcon, LinkIcon } from "@heroicons/react/16/solid";
import clsx from "clsx";
import type { MouseEvent } from "react";
import { useTranslation } from "react-i18next";
import type { CollectionOverviewResponse } from "src/api/generated";
import { CollectionMarker } from "src/components/collection-marker";
import { CONTEXT_MENU_TARGET, contextMenuTrigger } from "src/components/context-menu";
import type { MenuAt } from "src/components/context-menu";
import { useCollectionTarget } from "src/components/workspace/use-card-drop";
import { formatCurrency } from "src/utils/format";

/** The properties for {@link CollectionRow} */
export type CollectionRowProps = {
    /** The collection and what was counted in it */
    overview: CollectionOverviewResponse;
    /** Whether it is the active collection */
    active: boolean;
    /** Whether pointer or focus is on it */
    selected: boolean;
    /** Opens its cards, `keep` after a double click */
    onOpen: (event: MouseEvent, keep: boolean) => void;
    /** Notes pointer or focus arriving on it */
    onActivate: () => void;
    /** Opens its menu at a point */
    onMenu: (overview: CollectionOverviewResponse, at: MenuAt) => void;
};

/**
 * One collection in a line, for a Tab too narrow for tiles. Takes cards that are dropped on it.
 *
 * @returns the row
 */
export function CollectionRow({ overview, active, selected, onOpen, onActivate, onMenu }: CollectionRowProps) {
    const [t] = useTranslation("collection");
    const { collection } = overview;
    const { over, handlers } = useCollectionTarget(collection);
    return (
        <li
            {...handlers}
            {...contextMenuTrigger((at) => onMenu(overview, at))}
            onMouseEnter={onActivate}
            className={clsx("group/row relative", CONTEXT_MENU_TARGET)}
        >
            <a
                href={`/collections/${collection.uuid}/cards`}
                draggable={false}
                data-collection={collection.uuid}
                aria-current={active ? "true" : undefined}
                title={collection.description === "" ? collection.name : collection.description}
                onClick={(event) => onOpen(event, false)}
                onDoubleClick={(event) => onOpen(event, true)}
                onFocus={onActivate}
                className={clsx(
                    "flex items-center gap-2.5 rounded-(--radius-control) py-1.5 pr-9 pl-2 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-(--color-brand-500)",
                    over !== null
                        ? "bg-lime-400/40 ring-2 ring-lime-500"
                        : active
                          ? "bg-(--color-brand-500)/10"
                          : selected && "bg-lime-400/15",
                )}
            >
                <CollectionMarker color={collection.color} icon={collection.icon} size={"md"} />
                <span className={"flex min-w-0 flex-1 flex-col"}>
                    <span className={"flex items-center gap-1.5"}>
                        <span className={"truncate text-sm/5 font-medium text-zinc-950 dark:text-white"}>
                            {collection.name}
                        </span>
                        {collection.visibility === "Public" && (
                            <span
                                title={t("label.visibility-public")}
                                className={"shrink-0 text-zinc-500 dark:text-zinc-400"}
                            >
                                <GlobeAltIcon className={"size-3.5"} />
                            </span>
                        )}
                        {collection.visibility === "Unlisted" && (
                            <span
                                title={t("label.visibility-unlisted")}
                                className={"shrink-0 text-zinc-500 dark:text-zinc-400"}
                            >
                                <LinkIcon className={"size-3.5"} />
                            </span>
                        )}
                    </span>
                    <span className={"flex gap-1.5 text-xs/4 text-zinc-500 tabular-nums dark:text-zinc-400"}>
                        <span>{t("label.card-count", { cards: overview.cards })}</span>
                        {overview.price_eur_cents > 0 && (
                            <>
                                <span aria-hidden={true}>·</span>
                                <span>{formatCurrency(overview.price_eur_cents / 100)}</span>
                            </>
                        )}
                    </span>
                </span>
            </a>
            <button
                type={"button"}
                aria-label={t("button.collection-actions")}
                title={t("button.collection-actions")}
                onClick={(event) => {
                    const box = event.currentTarget.getBoundingClientRect();
                    onMenu(overview, { x: box.left, y: box.bottom + 4 });
                }}
                className={
                    "absolute top-1/2 right-1.5 -translate-y-1/2 rounded-(--radius-control) p-1 text-zinc-500 transition hover:bg-lime-400/25 focus:opacity-100 dark:text-zinc-400 pointer-fine:opacity-0 pointer-fine:group-focus-within/row:opacity-100 pointer-fine:group-hover/row:opacity-100"
                }
            >
                <EllipsisHorizontalIcon className={"size-4"} />
            </button>
        </li>
    );
}
