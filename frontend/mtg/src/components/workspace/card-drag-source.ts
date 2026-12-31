import type { DragEvent, PointerEvent } from "react";
import { showLabel } from "src/utils/deck-folder-drag";
import { pointerCard, pointerCardOf } from "src/utils/use-pointer-card";
import { cardDrag } from "src/workspace/card-drag";
import type { HeldCard } from "src/workspace/card-drop";

/** What marks a drag as a card of the Workspace */
const CARD_TYPE = "application/x-planarium-card";

/** The events that end a drag; a card that vanished while it was dragged never gets its own `dragend` */
const ENDS = ["dragend", "drop", "pointerdown", "pointermove"];

/** The kind of pointer that went down last */
let pointer = "mouse";

/**
 * Notes which kind of pointer went down, since the drag it may begin does not say
 *
 * @param event the pointer that went down
 */
export function noteCardPointer(event: PointerEvent) {
    pointer = event.pointerType;
}

/** Lets go of the card once the drag is over */
function release() {
    for (const name of ENDS) window.removeEventListener(name, release);
    cardDrag.end();
}

/**
 * Picks a card up with the mouse or a pen. A finger opens the menu of the card instead.
 *
 * @param event the drag that starts
 * @param card the card, `null` for something that cannot be dragged
 */
export function pickUpCard(event: DragEvent<HTMLElement>, card: HeldCard | null) {
    if (pointer === "touch" || card === null) {
        event.preventDefault();
        return;
    }
    if (card.from !== "search") event.dataTransfer.clearData();
    const name = card.from === "search" ? card.printing.name : (card.entry.card?.name ?? "");
    const copies = card.from === "search" ? 1 : card.entry.quantity;
    event.dataTransfer.setData(CARD_TYPE, name);
    event.dataTransfer.effectAllowed = "copyMove";
    showLabel(event, copies > 1 ? `${name} (${copies})` : name);
    cardDrag.start(card);
    for (const name of ENDS) window.addEventListener(name, release);
}

/**
 * Makes the cards within an element draggable: everything that names itself with {@link pointerCard}
 *
 * @param cardOf the card by that name, `null` where there is none
 *
 * @returns what to spread onto the element
 */
export function cardDragSource(cardOf: (key: string) => HeldCard | null) {
    return {
        /**
         * Makes the card under the pointer draggable, before the browser looks for something to drag
         *
         * @param event the pointer that went down
         */
        onPointerDownCapture: (event: PointerEvent) => {
            noteCardPointer(event);
            const key = pointerCardOf(event.target);
            if (key === null || !(event.target instanceof Element)) return;
            const [name] = Object.keys(pointerCard(key));
            const element = event.target.closest<HTMLElement>(`[${name}]`);
            if (element !== null) element.draggable = event.pointerType !== "touch";
        },
        /**
         * Picks the card up
         *
         * @param event the drag that starts
         */
        onDragStart: (event: DragEvent<HTMLElement>) => {
            const key = pointerCardOf(event.target);
            if (key !== null) pickUpCard(event, cardOf(key));
        },
    };
}
