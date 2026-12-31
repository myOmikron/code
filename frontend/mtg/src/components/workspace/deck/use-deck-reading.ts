import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import type { BracketRulesResponse, DeckZone, FormatRulesResponse } from "src/api/generated";
import { ZONE_ORDER } from "src/components/deck-labels";
import { advisorDeck, playedNames } from "src/utils/deck-advisor";
import type { AdvisorDeck } from "src/utils/deck-advisor";
import { checkDeck, deckTarget, detectedBracket } from "src/utils/deck-rules";
import type { DeckLegality } from "src/utils/deck-rules";
import { useDeckCombos } from "src/utils/use-deck-combos";
import type { OpenDeck } from "src/workspace/deck/deck-store";
import { deckRulesQuery } from "src/workspace/queries";

/** An open deck read against its format and its bracket */
export type DeckReading = {
    /** All formats */
    formats: Array<FormatRulesResponse>;
    /** What its format asks, `undefined` until read */
    rules: FormatRulesResponse | undefined;
    /** The brackets, empty for a format without them */
    brackets: Array<BracketRulesResponse>;
    /** The bracket it claims, `undefined` for none */
    claimed: BracketRulesResponse | undefined;
    /** The bracket it plays as, `null` for a format without brackets */
    detected: number | null;
    /** How many cards it is built to, `null` for no fixed number */
    target: number | null;
    /** The zones its format has */
    zones: Array<DeckZone>;
    /** What format and bracket have to say about it */
    legality: DeckLegality;
    /** The colours added cards have to keep to, `null` where any goes */
    identity: Array<string> | null;
    /** The deck as the advisor reads it */
    advisor: AdvisorDeck;
};

/**
 * The zones a deck of a format has
 *
 * @param format the format
 *
 * @returns the zones, in their order
 */
export function zonesOf(format: string): Array<DeckZone> {
    return ZONE_ORDER.filter((zone) => format !== "commander" || zone !== "Side");
}

/**
 * Reads an open deck against its format and its bracket
 *
 * @param open the deck
 *
 * @returns the reading, following every change of the deck
 */
export function useDeckReading(open: OpenDeck): DeckReading {
    const { deck, cards } = open;
    const offered = useQuery(deckRulesQuery).data;
    const commander = deck.format === "commander";
    const formats = offered?.formats ?? [];
    const rules = formats.find((format) => format.slug === deck.format);
    const brackets = useMemo(() => (rules?.has_brackets === true ? (offered?.brackets ?? []) : []), [rules, offered]);
    const claimed = brackets.find((entry) => entry.number === deck.bracket);
    const target = deckTarget(deck, rules);

    const advisor = useMemo(
        () => advisorDeck(cards, { allowedColorIdentity: deck.allowed_color_identity, targetSize: target }),
        [cards, deck.allowed_color_identity, target],
    );
    const played = useMemo(() => playedNames(cards), [cards]);
    const combos = useDeckCombos(advisor, played, [], commander && open.rights.edit);
    const complete = useMemo(
        () => (combos.data === null || combos.stale ? null : combos.data.complete.map((combo) => combo.card_names)),
        [combos.data, combos.stale],
    );
    const legality = useMemo(
        () => checkDeck(deck, cards, rules, claimed, complete),
        [deck, cards, rules, claimed, complete],
    );
    const zones = useMemo(() => zonesOf(deck.format), [deck.format]);
    const led = deck.allowed_color_identity != null || cards.some((entry) => entry.zone === "Commander");
    const identity = rules?.color_identity_locked === true && led ? legality.allowedColors : null;

    return {
        formats,
        rules,
        brackets,
        claimed,
        detected: detectedBracket(legality, brackets),
        target,
        zones,
        legality,
        identity,
        advisor,
    };
}
