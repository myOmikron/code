import { DeckTagsDialog } from "src/components/deck-tags-dialog";
import type { DeckTagsDialogProps } from "src/components/deck-tags-dialog";
import type { DeckActions } from "src/components/workspace/deck/use-deck-actions";
import type { ReadyDeck } from "src/components/workspace/deck/use-open-deck";

/** The properties for {@link DeckTagManager} */
export type DeckTagManagerProps = Pick<DeckTagsDialogProps, "open" | "onClose" | "onEditing"> & {
    /** The deck */
    deck: ReadyDeck;
    /** The changes the reader may make to it */
    actions: DeckActions;
};

/**
 * The tag manager of a deck, over whichever Tab asked for it. An Editor changes its Deck-only tags.
 *
 * @returns the dialog
 */
export function DeckTagManager({ deck, actions, ...dialog }: DeckTagManagerProps) {
    return (
        <DeckTagsDialog
            {...dialog}
            tags={deck.tags}
            scope={deck.rights.globalTags ? "both" : "local"}
            onCreate={actions.createTags}
            onUpdate={actions.updateTag}
            onDelete={actions.deleteTag}
        />
    );
}
