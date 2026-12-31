/**
 * What the buckets the statistics of a collection derive are called.
 *
 * Written as calls rather than as tables of key strings: the translation
 * scanner only ever reads keys spelled out inside a translate call, and one
 * reached through a variable is dropped as unused on its next sweep.
 * Every one of them falls back to the bare slug, which is what the server sends
 * for anything these do not know.
 */

import { useTranslation } from "react-i18next";
import type { Translate } from "src/utils/translate";

/**
 * The labels the statistics of a collection need
 *
 * @returns one function per thing that needs naming, each taking the slug it was counted under
 */
export function useCollectionLabels() {
    const [t] = useTranslation("collection");
    return {
        type: (key: string) => typeLabel(t, key),
        rarity: (key: string) => rarityLabel(t, key),
        color: (key: string) => colorLabel(t, key),
        spread: (key: string) => spreadLabel(t, key),
        value: (key: string) => valueLabel(t, key),
        format: (key: string) => formatLabel(t, key),
    };
}

/**
 * What a card type is called, see {@link useCollectionLabels}
 *
 * @param t the collection namespace's translate function
 * @param key the slug the statistics bucketed under
 *
 * @returns the label
 */
function typeLabel(t: Translate, key: string): string {
    switch (key) {
        case "land":
            return t("label.type-land");
        case "creature":
            return t("label.type-creature");
        case "planeswalker":
            return t("label.type-planeswalker");
        case "battle":
            return t("label.type-battle");
        case "instant":
            return t("label.type-instant");
        case "sorcery":
            return t("label.type-sorcery");
        case "enchantment":
            return t("label.type-enchantment");
        case "artifact":
            return t("label.type-artifact");
        case "conspiracy":
            return t("label.type-conspiracy");
        case "dungeon":
            return t("label.type-dungeon");
        case "phenomenon":
            return t("label.type-phenomenon");
        case "plane":
            return t("label.type-plane");
        case "scheme":
            return t("label.type-scheme");
        case "vanguard":
            return t("label.type-vanguard");
        case "other":
            return t("label.type-other");
        default:
            return key;
    }
}

/**
 * The rarities in the order they climb, which is the order they are shown in.
 *
 * `special` and `bonus` bring up the rear: they are not a step on the ladder
 * but their own thing — timeshifted sheets, bonus sheets — and putting them
 * among the four would break the reading of the ramp.
 */
const RARITY_ORDER = ["common", "uncommon", "rare", "mythic", "special", "bonus"];

/**
 * Where a rarity sits on the ladder
 *
 * @param rarity Scryfall's spelling of it
 *
 * @returns its position, with anything unrecognised sorted to the end
 */
export function rarityRank(rarity: string): number {
    const rank = RARITY_ORDER.indexOf(rarity);
    return rank === -1 ? RARITY_ORDER.length : rank;
}

/**
 * What a rarity is called, see {@link useCollectionLabels}
 *
 * Scryfall spells them lower case here, unlike the api's own enum, so this is
 * not the same mapping the card views use.
 *
 * @param t the collection namespace's translate function
 * @param key the slug the statistics bucketed under
 *
 * @returns the label
 */
function rarityLabel(t: Translate, key: string): string {
    switch (key) {
        case "mythic":
            return t("label.rarity-mythic");
        case "rare":
            return t("label.rarity-rare");
        case "uncommon":
            return t("label.rarity-uncommon");
        case "common":
            return t("label.rarity-common");
        case "special":
            return t("label.rarity-special");
        case "bonus":
            return t("label.rarity-bonus");
        default:
            return key;
    }
}

/**
 * What a colour is called, see {@link useCollectionLabels}
 *
 * @param t the collection namespace's translate function
 * @param key the slug the statistics bucketed under
 *
 * @returns the label
 */
function colorLabel(t: Translate, key: string): string {
    switch (key) {
        case "W":
            return t("label.color-white");
        case "U":
            return t("label.color-blue");
        case "B":
            return t("label.color-black");
        case "R":
            return t("label.color-red");
        case "G":
            return t("label.color-green");
        default:
            return key;
    }
}

/**
 * What a number of colours on a card is called, see {@link useCollectionLabels}
 *
 * @param t the collection namespace's translate function
 * @param key the slug the statistics bucketed under
 *
 * @returns the label
 */
function spreadLabel(t: Translate, key: string): string {
    switch (key) {
        case "0":
            return t("label.colors-none");
        case "1":
            return t("label.colors-one");
        case "2":
            return t("label.colors-two");
        case "3":
            return t("label.colors-three");
        case "4":
            return t("label.colors-four");
        case "5":
            return t("label.colors-five");
        default:
            return key;
    }
}

/**
 * What a price bracket is called, see {@link useCollectionLabels}
 *
 * @param t the collection namespace's translate function
 * @param key the slug the statistics bucketed under
 *
 * @returns the label
 */
function valueLabel(t: Translate, key: string): string {
    switch (key) {
        case "bulk":
            return t("label.value-bulk");
        case "low":
            return t("label.value-low");
        case "mid":
            return t("label.value-mid");
        case "high":
            return t("label.value-high");
        case "premium":
            return t("label.value-premium");
        case "chase":
            return t("label.value-chase");
        default:
            return key;
    }
}

/**
 * What a format is called, see {@link useCollectionLabels}
 *
 * @param t the collection namespace's translate function
 * @param key the slug the statistics bucketed under
 *
 * @returns the label
 */
function formatLabel(t: Translate, key: string): string {
    switch (key) {
        case "standard":
            return t("label.format-standard");
        case "future":
            return t("label.format-future");
        case "pioneer":
            return t("label.format-pioneer");
        case "modern":
            return t("label.format-modern");
        case "legacy":
            return t("label.format-legacy");
        case "vintage":
            return t("label.format-vintage");
        case "commander":
            return t("label.format-commander");
        case "duel":
            return t("label.format-duel");
        case "archon":
            return t("label.format-archon");
        case "predh":
            return t("label.format-predh");
        case "pauper":
            return t("label.format-pauper");
        case "paupercommander":
            return t("label.format-paupercommander");
        case "oathbreaker":
            return t("label.format-oathbreaker");
        case "brawl":
            return t("label.format-brawl");
        case "competitivebrawl":
            return t("label.format-competitivebrawl");
        case "standardbrawl":
            return t("label.format-standardbrawl");
        case "gladiator":
            return t("label.format-gladiator");
        case "penny":
            return t("label.format-penny");
        case "premodern":
            return t("label.format-premodern");
        case "oldschool":
            return t("label.format-oldschool");
        case "historic":
            return t("label.format-historic");
        case "timeless":
            return t("label.format-timeless");
        case "alchemy":
            return t("label.format-alchemy");
        case "tlr":
            return t("label.format-tlr");
        default:
            return key;
    }
}
