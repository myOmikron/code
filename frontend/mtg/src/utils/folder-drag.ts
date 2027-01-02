/**
 * Dragging things and folders into folders.
 *
 * Mouse only: on a touch screen the same gesture opens the menu, which offers
 * the move there.
 */

import { useEffect, useRef, useState } from "react";
import type { DragEvent } from "react";
import { UNFILED, canDrop } from "src/utils/folders";
import type { Dragged, FiledFolder, FolderPlace } from "src/utils/folders";

/** What marks a drag as one of these, so files and foreign links are left alone */
const DRAG_TYPE = "application/x-planarium-folder";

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

/** Finds the place under the pointer, `undefined` where nothing can be dropped */
export type PlaceFinder = (event: DragEvent<HTMLElement>) => FolderPlace | undefined;

/** What {@link useFiledDrag} hands back */
export type FiledDrag<Thing extends string> = {
    /** What is being dragged, `null` for nothing */
    dragged: Dragged<Thing> | null;
    /** Makes an element draggable, under the name shown at the pointer */
    source: (item: Dragged<Thing>, name: string) => DragSource;
    /** Makes an element take what is dropped on it, for one place or for the several within it */
    target: (place: FolderPlace | PlaceFinder) => DropTarget;
    /** Whether something that fits is held over this place */
    isOver: (place: FolderPlace) => boolean;
    /** Whether this thing or folder is being dragged */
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
 * Keeps track of the one thing or folder being dragged in one kind's tree. Drags
 * from another tree are left alone.
 *
 * @param holds the kind of thing filed in the tree
 * @param folders the folders of the tree
 * @param onMove puts what was dropped into its new folder, `null` for none
 *
 * @returns what to spread onto the elements taking part
 */
export function useFiledDrag<Thing extends string>(
    holds: Thing,
    folders: Array<FiledFolder>,
    onMove: (item: Dragged<Thing>, into: string | null) => void,
): FiledDrag<Thing> {
    const [dragged, setDragged] = useState<Dragged<Thing> | null>(null);
    const [over, setOver] = useState<FolderPlace | undefined>(undefined);
    const starting = useRef<number>(undefined);
    useEffect(() => () => window.clearTimeout(starting.current), []);

    /**
     * Remembers what was picked up, a moment later: a page that changes while the drag starts makes
     * Chromium give the drag up
     *
     * @param item what was picked up
     */
    function begin(item: Dragged<Thing>) {
        window.clearTimeout(starting.current);
        starting.current = window.setTimeout(() => setDragged(item));
    }

    /** Forgets the drag */
    function end() {
        window.clearTimeout(starting.current);
        setDragged(null);
        setOver(undefined);
    }

    /**
     * Where what is being dragged would land
     *
     * @param event the drag over a target
     * @param place the target's place, or what finds it
     *
     * @returns the place, `undefined` where it does not fit
     */
    function landing(event: DragEvent<HTMLElement>, place: FolderPlace | PlaceFinder): FolderPlace | undefined {
        const found = typeof place === "function" ? place(event) : place;
        if (dragged === null || found === undefined) return undefined;
        return canDrop(holds, dragged, found, folders) ? found : undefined;
    }

    return {
        dragged,
        source: (item, name) => {
            if (!window.matchMedia("(pointer: fine)").matches) return { draggable: false };
            return {
                draggable: true,
                onDragStart: (event) => {
                    event.dataTransfer.clearData();
                    event.dataTransfer.setData(DRAG_TYPE, item.uuid);
                    event.dataTransfer.effectAllowed = "move";
                    showLabel(event, name);
                    begin(item);
                },
                onDragEnd: end,
            };
        },
        target: (place) => ({
            onDragOver: (event) => {
                const found = landing(event, place);
                setOver(found);
                if (found === undefined) return;
                event.preventDefault();
                event.dataTransfer.dropEffect = "move";
            },
            onDragLeave: (event) => {
                const next = event.relatedTarget;
                if (next instanceof Node && event.currentTarget.contains(next)) return;
                const left = typeof place === "function" ? place(event) : place;
                setOver((current) => (current === left ? undefined : current));
            },
            onDrop: (event) => {
                const found = landing(event, place);
                if (dragged === null || found === undefined) return;
                event.preventDefault();
                end();
                onMove(dragged, found === UNFILED ? null : found);
            },
        }),
        isOver: (place) => dragged !== null && over === place,
        isDragged: (uuid) => dragged?.uuid === uuid,
    };
}
