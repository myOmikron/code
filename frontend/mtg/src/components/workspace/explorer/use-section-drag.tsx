import { useEffect, useRef } from "react";
import type { DragEvent, ReactNode } from "react";
import { useExplorer } from "src/components/workspace/explorer/explorer-context";
import { FolderTop } from "src/components/workspace/explorer/folder-top";
import { holdsCardLink } from "src/components/workspace/use-card-drop";
import { useFiledDrag } from "src/utils/folder-drag";
import type { DropTarget, FiledDrag } from "src/utils/folder-drag";
import type { Dragged, FiledFolder } from "src/utils/folders";
import { cardDrag } from "src/workspace/card-drag";
import { opensFor } from "src/workspace/explorer/hold-open";
import type { FiledKind, Held } from "src/workspace/explorer/hold-open";
import { sectionKey } from "src/workspace/explorer/section";

/** How long something is held over what is folded shut before it opens, in ms */
const OPEN_DELAY = 600;

/**
 * Where among the folders something is held
 *
 * @param event the drag over the section
 *
 * @returns the innermost folder there, `null` outside of all
 */
function folderAt(event: DragEvent<HTMLElement>): string | null {
    if (!(event.target instanceof Element)) return null;
    return event.target.closest<HTMLElement>("[data-folder]")?.dataset.folder ?? null;
}

/**
 * The card held over the Explorer
 *
 * @param event the drag over a section
 *
 * @returns the card, `null` while it is something else
 */
function heldCard(event: DragEvent<HTMLElement>): Held | null {
    const card = cardDrag.held();
    return card !== null || holdsCardLink(event) ? { kind: "card", card } : null;
}

/** What {@link useSectionDrag} hands back */
export type SectionDrag<Thing extends FiledKind> = Pick<FiledDrag<Thing>, "source" | "isOver" | "isDragged"> & {
    /** What to hand the frame of the section: takes what is dropped, and opens what is folded */
    target: DropTarget;
    /** What to show at the lower end of the section: where to drop what should lie in no folder */
    footer: ReactNode;
};

/**
 * Dragging in a section of the Explorer. Its things and folders go into its folders and out of them,
 * and what is folded shut opens once something that could go inside is held over it, a card included.
 * What another section holds finds no place here.
 *
 * @param section the section
 * @param holds the kind of thing filed in it
 * @param folders its folders
 * @param onMove puts what was dropped into its new folder, `null` for none
 *
 * @returns what to hand the section and its rows
 */
export function useSectionDrag<Thing extends FiledKind>(
    section: string,
    holds: Thing,
    folders: Array<FiledFolder>,
    onMove: (item: Dragged<Thing>, into: string | null) => void,
): SectionDrag<Thing> {
    const { isOpen, reveal } = useExplorer();
    const { dragged, source, target, isOver, isDragged } = useFiledDrag(holds, folders, onMove);
    const { onDragOver, onDragLeave, onDrop } = target(folderAt);
    const waiting = useRef<{ key: string; timer: ReturnType<typeof setTimeout> } | null>(null);

    /**
     * Opens something after a while, unless it is called for something else before
     *
     * @param key what opens, `null` for nothing
     */
    function openSoon(key: string | null) {
        if (waiting.current !== null) {
            if (waiting.current.key === key) return;
            clearTimeout(waiting.current.timer);
        }
        waiting.current = key === null ? null : { key, timer: setTimeout(() => reveal([key]), OPEN_DELAY) };
    }
    useEffect(() => () => clearTimeout(waiting.current?.timer), []);

    /**
     * What would open where something is held
     *
     * @param event the drag over the section
     *
     * @returns the folder or section, `null` where nothing is folded or what is held does not fit in
     */
    function foldedAt(event: DragEvent<HTMLElement>): string | null {
        const held: Held | null = dragged ?? heldCard(event);
        if (held === null) return null;
        const folder = isOpen(sectionKey(section)) ? folderAt(event) : null;
        const key = folder ?? sectionKey(section);
        return !isOpen(key) && opensFor({ holds, folders }, held, folder) ? key : null;
    }

    return {
        source,
        isOver,
        isDragged,
        target: {
            onDragOver: (event) => {
                openSoon(foldedAt(event));
                onDragOver(event);
            },
            onDragLeave: (event) => {
                const next = event.relatedTarget;
                if (!(next instanceof Node && event.currentTarget.contains(next))) openSoon(null);
                onDragLeave(event);
            },
            onDrop: (event) => {
                openSoon(null);
                onDrop(event);
            },
        },
        footer: dragged !== null && dragged.from !== null && <FolderTop kind={dragged.kind} over={isOver(null)} />,
    };
}
