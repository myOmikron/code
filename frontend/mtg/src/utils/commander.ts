/** The card data an effective mana value is read from */
export type CostedCard = {
    /** The complete type line */
    type_line: string;
    /** What the printed cost adds up to */
    mana_value: number;
};

/** A standing discount an eminence grants from the command zone */
type EminenceDiscount = {
    /** The creature type whose spells cost less */
    type: string;
    /** By how much */
    less: number;
};

/** The commanders whose eminence discounts spells — one exists in all of Magic */
const EMINENCE_DISCOUNTS: Record<string, EminenceDiscount> = {
    "The Ur-Dragon": { type: "Dragon", less: 1 },
};

/**
 * Mana values as the deck pays them, not as the cards are printed.
 *
 * An eminence that discounts spells works from the command zone, before the
 * commander is ever cast, so its deck pays the reduced cost in every game —
 * a curve bucketed by printed cost describes a deck nobody plays. Reducers
 * that must reach the battlefield first stay printed: they are a game state,
 * not a property of the deck.
 *
 * @param cards the deck's slots, the command zone among them
 *
 * @returns a card's mana value as cast, and whether a discount is in force
 */
export function effectiveManaValue(cards: Array<{ zone: string; card?: { name: string } | null }>): {
    /** A card's mana value with the standing discount counted in */
    of: (card: CostedCard) => number;
    /** Whether the deck's commander grants such a discount */
    eminence: boolean;
} {
    const discount = cards
        .filter((slot) => slot.zone === "Commander")
        .map((slot) => EMINENCE_DISCOUNTS[slot.card?.name ?? ""])
        .find((found) => found !== undefined);

    if (discount === undefined) return { of: (card) => card.mana_value, eminence: false };
    return {
        of: (card) =>
            card.type_line.includes(discount.type) ? Math.max(0, card.mana_value - discount.less) : card.mana_value,
        eminence: true,
    };
}

/** The card data needed to decide whether it may lead a Commander deck. */
export type CommanderCandidate = {
    /** The complete type line, including both faces where applicable. */
    typeLine: string;
    /** The complete Oracle text, including both faces where applicable. */
    oracleText: string;
};

/**
 * Whether a card is allowed in the command zone.
 *
 * Legendary creatures are the normal case. Legendary Backgrounds can be a
 * second commander, and the remaining exceptions state the permission in
 * their Oracle text (planeswalkers and cards such as Shorikai among them).
 *
 * @param card the card being considered
 *
 * @returns whether the card may lead the deck
 */
export function canBeCommander(card: CommanderCandidate): boolean {
    const type = card.typeLine.toLocaleLowerCase();
    const ordinary = type.includes("legendary") && (type.includes("creature") || type.includes("background"));
    return ordinary || /can be your commander/i.test(card.oracleText);
}

/** The card data {@link canPair} reads */
export type PairCandidate = CommanderCandidate & {
    /** The card's name, both faces where it has two */
    name: string;
};

/** The abilities that let a card share the command zone */
type Pairing = {
    partner: boolean;
    partnerWith: string | null;
    group: string | null;
    background: boolean;
    choosesBackground: boolean;
    doctor: boolean;
    companion: boolean;
};

/**
 * Reads a card's pairing abilities off its type line and rules text.
 *
 * @param card the card
 *
 * @returns what it pairs with
 */
function pairing(card: CommanderCandidate): Pairing {
    const found: Pairing = {
        partner: false,
        partnerWith: null,
        group: null,
        background: card.typeLine.includes("Background") && card.typeLine.includes("Enchantment"),
        choosesBackground: false,
        doctor: card.typeLine.includes("Time Lord Doctor"),
        companion: false,
    };
    for (const raw of card.oracleText.replaceAll(" // ", "\n").split("\n")) {
        const line = raw.split("(")[0].trim().replaceAll("’", "'");
        if (line === "Partner") found.partner = true;
        else if (line.startsWith("Partner with ")) found.partnerWith = line.slice("Partner with ".length).trim();
        else if (line.startsWith("Partner—")) found.group = line.slice("Partner—".length).trim();
        else if (line === "Friends forever") found.group = "Friends forever";
        else if (line === "Choose a Background") found.choosesBackground = true;
        else if (line === "Doctor's companion") found.companion = true;
    }
    return found;
}

/**
 * The one card a "Partner with" commander names.
 *
 * @param card the commander
 *
 * @returns the partner's name, `null` when it names none
 */
export function partnerWith(card: CommanderCandidate): string | null {
    return pairing(card).partnerWith;
}

/**
 * Whether two cards may share the command zone: Partner, Partner with, the
 * Partner groups such as Friends forever, a Background with a commander that
 * chooses one, and a Doctor with their companion.
 *
 * @param lead the commander already there
 * @param other the card that would join it
 *
 * @returns whether both may lead the deck together
 */
export function canPair(lead: PairCandidate, other: PairCandidate): boolean {
    if (lead.name === other.name) return false;
    const a = pairing(lead);
    const b = pairing(other);
    const front = (card: PairCandidate) => card.name.split(" // ")[0];
    if (a.partnerWith !== null || b.partnerWith !== null) {
        return a.partnerWith === front(other) || b.partnerWith === front(lead);
    }
    return (
        (a.partner && b.partner) ||
        (a.group !== null && a.group === b.group) ||
        (a.choosesBackground && b.background) ||
        (a.background && b.choosesBackground) ||
        (a.companion && b.doctor) ||
        (a.doctor && b.companion)
    );
}

/** The deck slot data {@link commanderCandidates} reads */
export type CandidateSlot = {
    /** The zone the slot sits in */
    zone: string;
    /** The card, when the catalog knows it */
    card?: { name: string; type_line: string } | null;
};

/**
 * The cards in a deck without a commander that could lead it, by name.
 *
 * Only legendary creatures are found: the deck's catalog data has no rules
 * text, so a card that grants itself the command zone there is missed.
 *
 * @param cards the deck's slots
 *
 * @returns the slots, none when the deck has a commander
 */
export function commanderCandidates<T extends CandidateSlot>(cards: Array<T>): Array<T> {
    if (cards.some((slot) => slot.zone === "Commander")) return [];
    return cards
        .filter((slot) => {
            const type = slot.card?.type_line.toLocaleLowerCase() ?? "";
            return slot.zone === "Main" && type.includes("legendary") && type.includes("creature");
        })
        .sort((a, b) => (a.card?.name ?? "").localeCompare(b.card?.name ?? ""));
}
