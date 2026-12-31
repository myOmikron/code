import { DeckTab } from "src/components/workspace/deck/deck-tab";
import { DeckPhysicalView } from "src/components/workspace/deck/deck-physical-view";

/**
 * The Physical deck of a deck: its owner acts on it, an Editor reads it
 *
 * @returns the view
 */
export function DeckPhysicalTab() {
    return <DeckTab needs={"edit"}>{(open) => <DeckPhysicalView open={open} />}</DeckTab>;
}
