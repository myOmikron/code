import { RectangleStackIcon } from "@heroicons/react/16/solid";
import clsx from "clsx";
import type { MouseEvent } from "react";
import { TREE_INDENT } from "src/components/workspace/deck-tree-folder";
import { useOpenPlace, useWorkspaceState } from "src/context/workspace-context";
import { deckPlace } from "src/workspace/deck-place";
import type { KnownDeck } from "src/workspace/known-decks";
import { subjectPath } from "src/workspace/subjects";

/** The properties for {@link DeckTreeRow} */
export type DeckTreeRowProps = {
    /** The deck */
    deck: KnownDeck;
    /** How deep it lies */
    depth: number;
};

/**
 * One deck of the tree: a click opens a preview, a double click keeps it. It is a link, so a new
 * browser window works as well.
 *
 * @returns the row
 */
export function DeckTreeRow({ deck, depth }: DeckTreeRowProps) {
    const openPlace = useOpenPlace();
    const active = useWorkspaceState((state) => state.actives.deck?.id === deck.uuid);
    const place = deckPlace(deck.uuid, deck.role);
    const info = { name: deck.name, role: deck.role };

    const open = (event: MouseEvent, preview: boolean) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey) return;
        event.preventDefault();
        openPlace(place, { preview, info });
    };

    return (
        <li>
            <a
                href={`${subjectPath(place.subject!)}/cards`}
                draggable={false}
                data-deck={deck.uuid}
                aria-current={active ? "true" : undefined}
                title={deck.owner === null ? deck.name : `${deck.name} · ${deck.owner}`}
                onClick={(event) => open(event, true)}
                onDoubleClick={(event) => open(event, false)}
                style={{ paddingLeft: `${1.5 + depth * TREE_INDENT}rem` }}
                className={clsx(
                    "flex items-center gap-1.5 rounded-(--radius-control) py-1 pr-2 text-sm select-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-(--color-brand-500)",
                    active
                        ? "bg-(--color-brand-500)/15 text-(--color-accent)"
                        : "text-zinc-950 hover:bg-lime-400/15 dark:text-white",
                )}
            >
                <RectangleStackIcon className={"size-4 shrink-0 opacity-60"} />
                <span className={"min-w-0 flex-1 truncate"}>{deck.name}</span>
                <span className={"text-xs text-zinc-500 tabular-nums dark:text-zinc-400"}>{deck.overview.cards}</span>
            </a>
        </li>
    );
}
