import type { FocusEvent, MouseEvent } from "react";
import { useWorkspace } from "src/context/workspace-context";
import { pointerCardOf } from "src/utils/use-pointer-card";
import type { SubjectRef } from "src/workspace/subjects";

/** What a list of Deck entries or stacks needs to know about one of them */
type ListedEntry = {
    /** The Deck entry or stack */
    uuid: string;
    /** Its printing */
    printing: string;
};

/** How a list of Deck entries or stacks reports which of them was touched */
export type EntryTouch = {
    /** Reports one, e.g. after it was turned over */
    touch: (entry: ListedEntry, flipped?: boolean) => void;
    /** What to spread onto the element around the list */
    handlers: {
        onMouseOver: (event: MouseEvent) => void;
        onFocus: (event: FocusEvent) => void;
    };
};

/**
 * Reports the cards of a list to the Card preview. Each of them names itself with `pointerCard`.
 *
 * @param subject the deck or collection
 * @param entryOf the card by that name, `null` where there is none
 * @param isFlipped whether the list shows the back of a card
 *
 * @returns the ways to report one
 */
export function useEntryTouch(
    subject: SubjectRef,
    entryOf: (uuid: string) => ListedEntry | null,
    isFlipped: (uuid: string) => boolean = () => false,
): EntryTouch {
    const { preview } = useWorkspace();
    const touch: EntryTouch["touch"] = ({ uuid, printing }, flipped = isFlipped(uuid)) =>
        preview.touch({ from: "entry", subject, uuid, printing, flipped });
    const touchAt = ({ target }: MouseEvent | FocusEvent) => {
        const uuid = pointerCardOf(target);
        const entry = uuid === null ? null : entryOf(uuid);
        if (entry !== null) touch(entry);
    };
    return { touch, handlers: { onMouseOver: touchAt, onFocus: touchAt } };
}
