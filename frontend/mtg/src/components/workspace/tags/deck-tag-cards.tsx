import { useMemo } from "react";
import { useDeckLabels } from "src/components/deck-labels";
import type { ReadyDeck } from "src/components/workspace/deck/use-open-deck";
import type { TagColumnCards } from "src/components/workspace/tags/tag-board";
import { TagCards } from "src/components/workspace/tags/tag-cards";
import { useTabId } from "src/context/workspace-context";
import { finishOf } from "src/utils/deck-foil";
import { hasChosenTag } from "src/workspace/tag-filter";

/** The properties for {@link DeckTagCards} */
export type DeckTagCardsProps = TagColumnCards & {
    /** The deck */
    open: ReadyDeck;
};

/**
 * The cards of a deck in the column of a tag, by name
 *
 * @returns the cards
 */
export function DeckTagCards({ open: { cards, tags, ref }, tag, column }: DeckTagCardsProps) {
    const labels = useDeckLabels();
    const tab = useTabId();
    const shown = useMemo(
        () =>
            cards
                .filter((entry) => hasChosenTag(entry.tags, [tag]))
                .sort((left, right) => (left.card?.name ?? "").localeCompare(right.card?.name ?? "")),
        [cards, tag],
    );
    return (
        <TagCards
            subject={ref}
            name={tag}
            tag={tag}
            tags={tags}
            cards={shown.map((entry) => ({
                ...entry,
                card: entry.card ?? null,
                finish: finishOf(entry),
                note: entry.zone === "Main" ? undefined : labels.zone(entry.zone),
            }))}
            heldOf={(uuid) => {
                const entry = shown.find((one) => one.uuid === uuid);
                return entry === undefined ? null : { from: "deck", deck: ref, entry, tab, column };
            }}
        />
    );
}
