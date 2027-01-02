import { RectangleStackIcon } from "@heroicons/react/16/solid";
import { useTranslation } from "react-i18next";
import type { MenuAt } from "src/components/context-menu";
import { ExplorerRow } from "src/components/workspace/explorer/explorer-row";
import { useCardTarget, useHeldCard } from "src/components/workspace/use-card-drop";
import { useOpenPlace, useWorkspaceState } from "src/context/workspace-context";
import { deckRights } from "src/utils/deck-rights";
import type { DragSource } from "src/utils/folder-drag";
import { deckPlace } from "src/workspace/deck-place";
import type { KnownDeck } from "src/workspace/known-decks";
import { subjectPath } from "src/workspace/subjects";

/** The properties for {@link DeckRow} */
export type DeckRowProps = {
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
 * One deck in the Explorer: a click opens a preview, a double click keeps it. A card dropped on it
 * goes to the main deck, and it can be dragged into a folder itself.
 *
 * @returns the row
 */
export function DeckRow({ deck, depth, onMenu, drag, dragged }: DeckRowProps) {
    const [t] = useTranslation("deck");
    const openPlace = useOpenPlace();
    const active = useWorkspaceState((state) => state.actives.deck?.id === deck.uuid);
    const { uuid, name, role, owner, overview } = deck;
    const place = deckPlace(uuid, role);
    const writable = deckRights(role).edit;
    const refuses = useHeldCard() !== null && !writable;
    const cards = useCardTarget(() => ({
        to: "deck",
        deck: place.subject!,
        name,
        zone: "Main",
        aimed: true,
        writable,
    }));

    return (
        <ExplorerRow
            id={uuid}
            name={name}
            title={owner === null ? name : `${name} · ${owner}`}
            icon={<RectangleStackIcon className={"size-4 shrink-0 opacity-60"} />}
            href={`${subjectPath(place.subject!)}/cards`}
            onOpen={(keep) => openPlace(place, { preview: !keep, info: { name, role } })}
            onMenu={(at) => onMenu(deck, at)}
            menuLabel={t("button.deck-actions")}
            depth={depth}
            active={active}
            count={overview.cards}
            cards={cards}
            refuses={refuses}
            drag={drag}
            dragged={dragged}
        />
    );
}
