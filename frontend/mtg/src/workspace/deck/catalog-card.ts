import type { CardRarity, DeckCardCatalogResponse, DeckCardResponse, ListedEntryResponse } from "src/api/generated";
import type { Printing } from "src/utils/scryfall";

/** The rarities the catalog keeps, by Scryfall's spelling */
const RARITIES: Record<string, CardRarity> = {
    common: "Common",
    uncommon: "Uncommon",
    rare: "Rare",
    mythic: "Mythic",
    special: "Special",
    bonus: "Bonus",
};

/**
 * What the catalog says about a printing, as far as the printing tells, to show a card before the
 * server has answered
 *
 * @param printing the printing
 *
 * @returns the card, without the flags of the bracket rules
 */
export function catalogCard(printing: Printing): NonNullable<DeckCardResponse["card"]> {
    const cents = (euro: number | null) => (euro === null ? null : Math.round(euro * 100));
    const card: DeckCardCatalogResponse = {
        name: printing.name,
        oracle_id: printing.oracleId === "" ? null : printing.oracleId,
        set_code: printing.setCode,
        set_name: printing.setName,
        collector_number: printing.collectorNumber,
        lang: "en",
        type_line: printing.typeLine,
        mana_cost: printing.manaCost,
        mana_value: printing.manaValue,
        color_identity: printing.colorIdentity.join(""),
        rarity: RARITIES[printing.rarity] ?? "Common",
        finishes: printing.finishes,
        legal_formats: Object.entries(printing.legalities).flatMap(([format, legality]) =>
            legality === "legal" || legality === "restricted" ? [format] : [],
        ),
        image_small: printing.imageUrl,
        image_normal: printing.largeImageUrl,
        image_back_small: printing.backImageUrl,
        image_back_normal: printing.backLargeImageUrl,
        price_eur_cents: cents(printing.priceEur),
        price_eur_foil_cents: cents(printing.priceEurFoil),
        produced_mana: [],
        reserved: printing.reserved,
        extra_turns: false,
        fast_mana: false,
        game_changer: false,
        mass_land_denial: false,
    };
    return card;
}

/**
 * What the catalog says about a card of a collection, to show it in a deck before the server has
 * answered. A collection does not know about bans and brackets, so that the card counts as allowed.
 *
 * @param listed the card as the collection lists it
 * @param format the format of the deck
 *
 * @returns the card, without the flags of the bracket rules
 */
export function cardFromCollection(
    listed: NonNullable<ListedEntryResponse["card"]>,
    format: string,
): NonNullable<DeckCardResponse["card"]> {
    return {
        ...listed,
        mana_cost: "",
        legal_formats: [format],
        produced_mana: [],
        extra_turns: false,
        fast_mana: false,
        game_changer: false,
        mass_land_denial: false,
    };
}
