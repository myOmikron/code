import { LockClosedIcon, RectangleStackIcon } from "@heroicons/react/16/solid";
import clsx from "clsx";
import type { MouseEvent } from "react";
import { useTranslation } from "react-i18next";
import { CONTEXT_MENU_TARGET, contextMenuTrigger } from "src/components/context-menu";
import type { MenuAt } from "src/components/context-menu";
import { TREE_INDENT } from "src/components/workspace/deck-tree-folder";
import { ROW_COUNT, RowActions } from "src/components/workspace/row-actions";
import { useCardTarget, useHeldCard } from "src/components/workspace/use-card-drop";
import { useOpenPlace, useWorkspaceState } from "src/context/workspace-context";
import type { DragSource } from "src/utils/deck-folder-drag";
import { deckRights } from "src/utils/deck-rights";
import { deckPlace } from "src/workspace/deck-place";
import type { KnownDeck } from "src/workspace/known-decks";
import { subjectPath } from "src/workspace/subjects";

/** The properties for {@link DeckTreeRow} */
export type DeckTreeRowProps = {
    /** The deck */
    deck: KnownDeck;
    /** How deep it lies */
    depth: number;
    /** Opens its menu at a point */
    onMenu: (deck: KnownDeck, at: MenuAt) => void;
    /** Lets it be dragged into a folder, left out for a deck of somebody else */
    drag?: DragSource;
    /** Whether it is being dragged */
    dragged?: boolean;
};

/**
 * One deck of the tree: a click opens a preview, a double click keeps it. It is a link, so a new
 * browser window works as well. A card dropped on it goes to the main deck, and it can be dragged
 * into a folder itself.
 *
 * @returns the row
 */
export function DeckTreeRow({ deck, depth, onMenu, drag, dragged = false }: DeckTreeRowProps) {
    const [t] = useTranslation("deck");
    const openPlace = useOpenPlace();
    const active = useWorkspaceState((state) => state.actives.deck?.id === deck.uuid);
    const place = deckPlace(deck.uuid, deck.role);
    const info = { name: deck.name, role: deck.role };

    const writable = deckRights(deck.role).edit;
    const refuses = useHeldCard() !== null && !writable;
    const { over, handlers } = useCardTarget(() => ({
        to: "deck",
        deck: place.subject!,
        name: deck.name,
        zone: "Main",
        aimed: true,
        writable,
    }));

    const open = (event: MouseEvent, preview: boolean) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey) return;
        event.preventDefault();
        openPlace(place, { preview, info });
    };

    const menu = (at: MenuAt) => onMenu(deck, at);

    return (
        <li {...contextMenuTrigger(menu)} className={clsx("group/row relative", CONTEXT_MENU_TARGET)}>
            <a
                {...handlers}
                href={`${subjectPath(place.subject!)}/cards`}
                draggable={false}
                {...drag}
                data-deck={deck.uuid}
                data-drop-refused={refuses ? true : undefined}
                aria-current={active ? "true" : undefined}
                title={deck.owner === null ? deck.name : `${deck.name} · ${deck.owner}`}
                onClick={(event) => open(event, true)}
                onDoubleClick={(event) => open(event, false)}
                style={{ paddingLeft: `${1.5 + depth * TREE_INDENT}rem` }}
                className={clsx(
                    "flex items-center gap-1.5 rounded-(--radius-control) py-1 pr-2 text-sm select-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-(--color-brand-500)",
                    over !== null
                        ? "bg-lime-400 text-zinc-950"
                        : active
                          ? "bg-(--color-brand-500)/15 text-(--color-accent)"
                          : "text-zinc-950 hover:bg-lime-400/15 dark:text-white",
                    (refuses || dragged) && "opacity-40",
                )}
            >
                <RectangleStackIcon className={"size-4 shrink-0 opacity-60"} />
                <span className={"min-w-0 flex-1 truncate"}>{deck.name}</span>
                {refuses ? (
                    <LockClosedIcon className={"size-3.5 shrink-0"} />
                ) : (
                    <span
                        className={clsx(
                            ROW_COUNT,
                            over === null ? "text-zinc-500 dark:text-zinc-400" : "text-zinc-800",
                        )}
                    >
                        {deck.overview.cards}
                    </span>
                )}
            </a>
            <RowActions label={t("button.deck-actions")} onMenu={menu} />
        </li>
    );
}
