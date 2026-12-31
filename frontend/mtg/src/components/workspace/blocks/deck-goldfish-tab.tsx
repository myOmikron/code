import { DeckTab } from "src/components/workspace/deck/deck-tab";
import { GoldfishView } from "src/components/workspace/goldfish/goldfish-view";

/**
 * Playing a deck against nobody, for those who may edit it
 *
 * @returns the view
 */
export function DeckGoldfishTab() {
    return <DeckTab needs={"edit"}>{(open) => <GoldfishView open={open} />}</DeckTab>;
}
