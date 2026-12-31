/** Following the advisor: every move changes the shared deck, so all its Tabs show it at once */

import type { DeckCardResponse } from "src/api/generated";
import type { CutCandidate, Suggestion } from "src/api/graph-generated";
import { suggestionAddQuantity } from "src/utils/deck-advisor";
import { defaultFoil } from "src/utils/default-finish";
import type { Printing } from "src/utils/scryfall";
import type { AdvisorSession } from "src/workspace/deck/advisor-session";
import { catalogCard } from "src/workspace/deck/catalog-card";
import type { NewCopies } from "src/workspace/deck/deck-content";
import type { OpenDeck } from "src/workspace/deck/deck-store";

/** What the advisor says about a card, as far as putting it into the deck goes */
export type AdvisedCard = Pick<Suggestion, "oracle_id" | "type_line">;

/** A suggested card and the printing it goes in as */
export type PackageCard = {
    /** What the advisor suggests */
    suggestion: AdvisedCard;
    /** The printing */
    printing: Printing;
};

/** The ways to follow the advisor. Each answers whether it was written, `null` where its card has left the main deck. */
export type AdviceMoves = {
    /** Adds a card to the main deck, a basic land as a handful in a deck of so many colours */
    add: (card: AdvisedCard, printing: Printing, colors: number) => Promise<boolean>;
    /** Takes the copies of an added card out again */
    takeBack: (card: AdvisedCard, colors: number) => Promise<boolean>;
    /** Puts a card into the maybeboard, unless it is there already */
    park: (card: AdvisedCard, printing: Printing) => Promise<boolean>;
    /** Trades one copy for another card */
    swap: (going: Pick<CutCandidate, "oracle_id">, card: AdvisedCard, printing: Printing) => Promise<boolean> | null;
    /** Takes one copy out, and hands it out for {@link AdviceMoves.restore} */
    cut: (going: Pick<CutCandidate, "oracle_id">) => { copy: DeckCardResponse; written: Promise<boolean> } | null;
    /** Puts a copy back that was cut */
    restore: (copy: DeckCardResponse) => Promise<boolean>;
    /** Adds several cards as one Deck change */
    addPackage: (cards: Array<PackageCard>, colors: number) => Promise<boolean>;
    /** Takes the package that was added last out again */
    takeBackPackage: (cards: Array<PackageCard>, colors: number) => Promise<boolean>;
};

/**
 * The ways to follow the advisor for a deck
 *
 * @param deck gives the deck as it is right now
 * @param session what the deck's advisor Tabs share
 *
 * @returns the moves, all without effect for a reader who may not edit the deck
 */
export function adviceMoves(deck: () => OpenDeck, session: AdvisorSession): AdviceMoves {
    const entryOf = (oracleId: string, zone: DeckCardResponse["zone"] = "Main") =>
        deck().cards.find((entry) => entry.zone === zone && entry.card?.oracle_id === oracleId);
    const refused = Promise.resolve(false);

    const takeOut = (card: AdvisedCard, colors: number): Promise<boolean> => {
        const held = entryOf(card.oracle_id);
        if (held === undefined) return refused;
        return (
            deck().edit?.setQuantity(held.uuid, held.quantity - suggestionAddQuantity(card.type_line, colors)) ??
            refused
        );
    };
    const copiesOf = (printing: Printing, quantity: number, zone: DeckCardResponse["zone"]): NewCopies => ({
        printing: printing.id,
        quantity,
        zone,
        foil: defaultFoil(printing.finishes),
        card: catalogCard(printing),
    });

    return {
        add: (card, printing, colors) => {
            const { edit } = deck();
            if (edit === null) return refused;
            const quantity = suggestionAddQuantity(card.type_line, colors);
            const held = entryOf(card.oracle_id);
            return session.accept(
                [card.oracle_id],
                held === undefined
                    ? edit.putCopies(copiesOf(printing, quantity, "Main"))
                    : edit.setQuantity(held.uuid, held.quantity + quantity),
            );
        },
        takeBack: (card, colors) => {
            session.takeBack([card.oracle_id]);
            return takeOut(card, colors);
        },
        park: (card, printing) => {
            if (entryOf(card.oracle_id, "Maybe") !== undefined) return refused;
            return deck().edit?.putCopies(copiesOf(printing, 1, "Maybe")) ?? refused;
        },
        swap: (going, card, printing) => {
            const held = entryOf(going.oracle_id);
            if (held === undefined) return null;
            const written = deck().edit?.swap(held.uuid, { printing, quantity: 1 }) ?? refused;
            return session.accept([card.oracle_id], written);
        },
        cut: (going) => {
            const held = entryOf(going.oracle_id);
            if (held === undefined) return null;
            const written = deck().edit?.setQuantity(held.uuid, held.quantity - 1) ?? refused;
            return { copy: { ...held, quantity: 1 }, written };
        },
        restore: (copy) => deck().edit?.restore(copy) ?? refused,
        addPackage: (cards, colors) => {
            const { edit } = deck();
            if (edit === null || cards.length === 0) return refused;
            const copies = cards.map(({ suggestion, printing }): NewCopies => {
                const quantity = suggestionAddQuantity(suggestion.type_line, colors);
                const held = entryOf(suggestion.oracle_id);
                if (held === undefined) return copiesOf(printing, quantity, "Main");
                return { printing: held.printing, quantity, zone: "Main", foil: held.foil, card: held.card };
            });
            return session.accept(
                cards.map(({ suggestion }) => suggestion.oracle_id),
                edit.fill(copies),
            );
        },
        takeBackPackage: async (cards, colors) => {
            session.takeBack(cards.map(({ suggestion }) => suggestion.oracle_id));
            const { own } = deck();
            if (own !== null) return own.undo();
            const written = await Promise.all(cards.map(({ suggestion }) => takeOut(suggestion, colors)));
            return written.every(Boolean);
        },
    };
}
