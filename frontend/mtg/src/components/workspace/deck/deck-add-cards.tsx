import { RectangleStackIcon } from "@heroicons/react/20/solid";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import type { DeckZone } from "src/api/generated";
import { ZoneChoice } from "src/components/add-cards-dialog";
import { BracketBreakMark } from "src/components/bracket-break-mark";
import { AddCardsView } from "src/components/workspace/add-cards-view";
import type { DeckActions } from "src/components/workspace/deck/use-deck-actions";
import { useDeckReading } from "src/components/workspace/deck/use-deck-reading";
import type { ReadyDeck } from "src/components/workspace/deck/use-open-deck";
import { useSearchConstraints } from "src/components/workspace/deck/use-search-constraints";
import { useTabView } from "src/context/workspace-context";
import { copiesOf, zoneEntryOf } from "src/utils/deck-entry";
import type { Printing } from "src/utils/scryfall";
import { useBracketMarks } from "src/utils/use-bracket-marks";

/** The zones in which a card counts as already in the deck */
const INCLUDED_ZONES: Array<DeckZone> = ["Main", "Commander", "Side", "Maybe"];

/**
 * Names the zone an "Add cards" Tab adds to within the view of the Tab
 *
 * @param deck the deck's uuid
 *
 * @returns the key
 */
export function addZoneKey(deck: string): string {
    return `zone:${deck}`;
}

/** The properties for {@link DeckAddCards} */
export type DeckAddCardsProps = {
    /** The deck */
    open: ReadyDeck;
    /** The changes to the deck */
    actions: DeckActions;
};

/**
 * The card search that adds to a deck
 *
 * @returns the view
 */
export function DeckAddCards({ open, actions }: DeckAddCardsProps) {
    const [t] = useTranslation("workspace-cards");
    const { cards, deck, ref } = open;
    const reading = useDeckReading(open);
    const { claimed, legality, target, zones } = reading;
    const [wanted, setZone] = useTabView<DeckZone>(addZoneKey(ref.id), "Main");
    const zone = zones.includes(wanted) ? wanted : "Main";
    const constraints = useSearchConstraints(open, reading, zone);
    const [hits, setHits] = useState<Array<Printing>>([]);
    const candidates = useMemo(() => hits.map((printing) => ({ name: printing.name, printing: printing.id })), [hits]);
    const counted = zone === "Main" || zone === "Commander";
    const marks = useBracketMarks(legality, counted ? claimed : undefined, candidates);
    const commander = deck.format === "commander";

    return (
        <AddCardsView
            icon={RectangleStackIcon}
            name={deck.name}
            note={
                target === null
                    ? t("description.deck-count", { count: legality.cards })
                    : t("description.deck-count-of", { count: legality.cards, target })
            }
            place={<ZoneChoice zone={zone} zones={zones} onChange={setZone} />}
            unique={"cards"}
            constraints={constraints}
            countOf={(printing) => copiesOf(cards, zone, printing)}
            includedOf={(printing) =>
                cards.some((entry) => INCLUDED_ZONES.includes(entry.zone) && entry.card?.name === printing.name)
            }
            onAdd={async (printing) => {
                const outcome = await actions.add(printing, { zone, anyPrinting: true });
                return outcome !== "refused" && outcome !== "failed";
            }}
            onRemove={async (printing) => {
                const entry = zoneEntryOf(cards, zone, printing);
                if (entry !== undefined) actions.setQuantity(entry, entry.quantity - 1);
            }}
            onResults={setHits}
            markOf={(printing) =>
                claimed === undefined ? null : (
                    <BracketBreakMark breaks={marks(printing.name)} bracket={claimed.number} />
                )
            }
            graph={commander}
            graphIdentity={reading.identity ?? undefined}
            clearNameSearches={commander}
        />
    );
}
