import { useMemo, useState } from "react";
import type { DeckZone } from "src/api/generated";
import { AddCardsDialog } from "src/components/add-cards-dialog";
import { BracketBreakMark } from "src/components/bracket-break-mark";
import { useSearchConstraints } from "src/components/workspace/deck/use-search-constraints";
import type { DeckActions } from "src/components/workspace/deck/use-deck-actions";
import type { DeckReading } from "src/components/workspace/deck/use-deck-reading";
import { zoneEntryOf } from "src/utils/deck-entry";
import type { Printing } from "src/utils/scryfall";
import { useBracketMarks } from "src/utils/use-bracket-marks";
import type { OpenDeck } from "src/workspace/deck/deck-store";

/** The zones in which a card counts as already in the deck */
const INCLUDED_ZONES: Array<DeckZone> = ["Main", "Commander", "Side", "Maybe"];

/** The properties for {@link DeckAddDialog} */
export type DeckAddDialogProps = {
    /** Whether the dialog is on screen */
    shown: boolean;
    /** Closes it */
    onClose: () => void;
    /** The deck */
    open: OpenDeck;
    /** The deck read against its format */
    reading: DeckReading;
    /** The changes to the deck */
    actions: DeckActions;
    /** The zone the cards go into */
    zone: DeckZone;
    /** Picks another one */
    onChangeZone: (zone: DeckZone) => void;
};

/**
 * The card search that adds to a deck
 *
 * @returns the dialog
 */
export function DeckAddDialog({ shown, onClose, open, reading, actions, zone, onChangeZone }: DeckAddDialogProps) {
    const { cards, deck } = open;
    const { claimed, legality } = reading;
    const constraints = useSearchConstraints(open, reading, zone);
    const [hits, setHits] = useState<Array<Printing>>([]);
    const candidates = useMemo(() => hits.map((printing) => ({ name: printing.name, printing: printing.id })), [hits]);
    const counted = zone === "Main" || zone === "Commander";
    const marks = useBracketMarks(legality, counted ? claimed : undefined, candidates);
    const commander = deck.format === "commander";

    return (
        <AddCardsDialog
            open={shown}
            zone={zone}
            zones={reading.zones}
            onChangeZone={onChangeZone}
            constraints={constraints}
            countOf={(printing) =>
                cards
                    .filter((entry) => entry.zone === zone && entry.card?.name === printing.name)
                    .reduce((sum, entry) => sum + entry.quantity, 0)
            }
            includedOf={(printing) =>
                cards.some((entry) => INCLUDED_ZONES.includes(entry.zone) && entry.card?.name === printing.name)
            }
            onAdd={async (printing) => {
                await actions.add(printing, { zone, anyPrinting: true });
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
            onClose={onClose}
            graph={commander}
            graphIdentity={reading.identity ?? undefined}
            clearNameSearches={commander}
        />
    );
}
