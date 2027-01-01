import { useCardTarget, useHeldCard } from "src/components/workspace/use-card-drop";
import type { CardTarget } from "src/components/workspace/use-card-drop";
import { useKeepTab } from "src/context/workspace-context";
import { effectOf } from "src/workspace/card-drop";
import type { DropPlace } from "src/workspace/card-drop";

/** What a tag shows while a card is dragged, and what lets it be dropped there */
export type TagTarget = {
    /** Whether a card it takes is held over it */
    over: boolean;
    /** Whether the card being dragged cannot be dropped there */
    refuses: boolean;
    /** Whether that is so because the reader may not assign the tag */
    locked: boolean;
    /** What to spread onto the element */
    handlers: CardTarget["handlers"];
};

/**
 * Lets cards be dropped on a tag, or on the place of the cards without one
 *
 * @param place the tag
 *
 * @returns the target
 */
export function useTagTarget(place: DropPlace): TagTarget {
    const held = useHeldCard();
    const { over, handlers } = useCardTarget(() => place, useKeepTab());
    return {
        over: over !== null,
        refuses: held !== null && effectOf(held, place) === null,
        locked: held !== null && place.to === "tag" && !place.writable,
        handlers,
    };
}
