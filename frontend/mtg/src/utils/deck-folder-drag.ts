/**
 * Dragging decks and folders into folders.
 *
 * Mouse only: on a touch screen the same gesture opens the menu, which offers
 * the move there.
 */

import { useState } from "react";
import type { DragEvent } from "react";
import type { DeckFolderResponse } from "src/api/generated";
import { UNFILED, canDrop } from "src/utils/deck-folders";
import type { Dragged, FolderPlace } from "src/utils/deck-folders";

/** What marks a drag as one of these, so files and foreign links are left alone */
const DRAG_TYPE = "application/x-planarium-deck-folder";

/** The handlers of something that can be dragged */
export type DragSource = {
    /** Whether the browser lets it be picked up */
    draggable: boolean;
    /** Picks it up */
    onDragStart?: (event: DragEvent<HTMLElement>) => void;
    /** Lets go of it, wherever that was */
    onDragEnd?: () => void;
};

/** The handlers of a place something can be dropped */
export type DropTarget = {
    /** Accepts what is held over it */
    onDragOver: (event: DragEvent<HTMLElement>) => void;
    /** Notices that it moved on */
    onDragLeave: (event: DragEvent<HTMLElement>) => void;
    /** Takes what was dropped */
    onDrop: (event: DragEvent<HTMLElement>) => void;
};

/** What {@link useFolderDrag} hands back */
export type FolderDrag = {
    /** Makes an element draggable, under the name shown at the pointer */
    source: (item: Dragged, name: string) => DragSource;
    /** Makes an element take what is dropped on it */
    target: (place: FolderPlace) => DropTarget;
    /** Whether something that fits is held over this place */
    isOver: (place: FolderPlace) => boolean;
    /** Whether this deck or folder is being dragged */
    isDragged: (uuid: string) => boolean;
};

/**
 * Puts a small label at the pointer in place of a picture of the whole tile
 *
 * @param event the drag that starts
 * @param name what the label says
 */
export function showLabel(event: DragEvent<HTMLElement>, name: string) {
    const label = document.createElement("div");
    label.textContent = name;
    label.className =
        "fixed -top-96 left-0 max-w-64 truncate rounded-lg bg-lime-400 px-3 py-1.5 text-sm font-medium text-zinc-950";
    document.body.append(label);
    event.dataTransfer.setDragImage(label, -12, -8);
    window.setTimeout(() => label.remove());
}

/**
 * Keeps track of the one deck or folder being dragged on a page.
 *
 * @param folders the account's folders
 * @param onMove puts what was dropped into its new folder, `null` for none
 *
 * @returns what to spread onto the elements taking part
 */
export function useFolderDrag(
    folders: Array<DeckFolderResponse>,
    onMove: (item: Dragged, into: string | null) => void,
): FolderDrag {
    const [dragged, setDragged] = useState<Dragged | null>(null);
    const [over, setOver] = useState<FolderPlace | undefined>(undefined);

    /** Forgets the drag */
    function end() {
        setDragged(null);
        setOver(undefined);
    }

    return {
        source: (item, name) => {
            if (!window.matchMedia("(pointer: fine)").matches) return { draggable: false };
            return {
                draggable: true,
                onDragStart: (event) => {
                    event.dataTransfer.setData(DRAG_TYPE, item.uuid);
                    event.dataTransfer.effectAllowed = "move";
                    showLabel(event, name);
                    setDragged(item);
                },
                onDragEnd: end,
            };
        },
        target: (place) => ({
            onDragOver: (event) => {
                if (dragged === null || !canDrop(dragged, place, folders)) return;
                event.preventDefault();
                event.dataTransfer.dropEffect = "move";
                setOver(place);
            },
            onDragLeave: (event) => {
                const next = event.relatedTarget;
                if (next instanceof Node && event.currentTarget.contains(next)) return;
                setOver((current) => (current === place ? undefined : current));
            },
            onDrop: (event) => {
                if (dragged === null || !canDrop(dragged, place, folders)) return;
                event.preventDefault();
                end();
                onMove(dragged, place === UNFILED ? null : place);
            },
        }),
        isOver: (place) => dragged !== null && over === place,
        isDragged: (uuid) => dragged?.uuid === uuid,
    };
}
