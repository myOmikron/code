//! Which faces the scanner index holds, derived from Scryfall's bulk files.
//!
//! Two sources make up the catalogue. Every paper printing of `default_cards`, one row per face
//! with an image, and from `all_cards` every printing in one of {@link INDEX_LANGUAGES} that is
//! not already among them and has a real scan, front face only. A face's identity is its
//! Scryfall id and face index; its image's version is the timestamp Scryfall puts on the image
//! url, which changes when the image is replaced.

/** The languages besides English whose printings the index holds, in catalogue order. */
export const INDEX_LANGUAGES = ["ko", "zht", "ru", "pt", "zhs", "it", "es", "de", "fr", "ja"];

/** Image statuses that are a scan of the printing itself, not a placeholder. */
const SCANNED = new Set(["highres_scan", "lowres"]);

/**
 * A Scryfall card object, as far as the catalogue reads it
 */
export type ScryfallCard = Record<string, any>;

/**
 * One row of faces.jsonl, plus where its image is downloaded from
 */
export type CatalogueFace = {
    id: string;
    face: number;
    name: string;
    lang: string;
    set: string;
    collectorNumber: string;
    /** Path of the image, relative to the cache */
    image: string;
    /** Scryfall's version of the image, from its url */
    imageVersion: string;
    /** Where the image comes from; not written to faces.jsonl */
    url: string;
    [field: string]: unknown;
};

/**
 * The version Scryfall stamps on an image url
 *
 * @param url an `image_uris` entry
 * @returns the query string's value, empty when there is none
 */
export function imageVersion(url: string): string {
    const query = url.indexOf("?");
    return query === -1 ? "" : url.slice(query + 1);
}

/**
 * Where a face's image lives in the cache
 *
 * @param id Scryfall id
 * @param face face index
 * @returns the path relative to the cache
 */
export function imagePath(id: string, face: number): string {
    return `images/${id.slice(0, 2)}/${id}_${face}.jpg`;
}

/**
 * The name a non-English printing carries on its title bar
 *
 * @param card the printing
 * @param face the face, when the card has several
 * @returns the printed name, or undefined
 */
function printedName(card: ScryfallCard, face?: ScryfallCard): string | undefined {
    if (card.lang === "en") return undefined;
    return face?.printed_name ?? card.printed_name ?? card.card_faces?.[0]?.printed_name ?? undefined;
}

/**
 * What every face of a printing shares
 *
 * @param card the printing
 * @returns the shared fields
 */
function printing(card: ScryfallCard): {
    id: string;
    set: string;
    collectorNumber: string;
    lang: string;
    [field: string]: unknown;
} {
    return {
        id: card.id,
        oracleId: card.oracle_id ?? null,
        set: card.set,
        setName: card.set_name,
        setType: card.set_type,
        collectorNumber: card.collector_number,
        lang: card.lang,
        layout: card.layout,
        rarity: card.rarity,
        frame: card.frame,
        frameEffects: card.frame_effects ?? [],
        borderColor: card.border_color,
        fullArt: Boolean(card.full_art),
        textless: Boolean(card.textless),
        promo: Boolean(card.promo),
        promoTypes: card.promo_types ?? [],
        finishes: card.finishes ?? [],
        releasedAt: card.released_at,
        digital: Boolean(card.digital),
    };
}

/**
 * The faces of a `default_cards` printing.
 *
 * Single-faced cards carry `image_uris` themselves; layouts like transform and modal_dfc carry
 * one per entry in `card_faces`. Split and adventure cards are a single physical face.
 *
 * @param card the printing
 * @param size which image size to fetch
 * @returns its faces, empty for a printing that is not on paper or has no image
 */
export function defaultFaces(card: ScryfallCard, size = "normal"): CatalogueFace[] {
    if (!card.games?.includes("paper")) return [];
    const base = printing(card);
    const display = (face: ScryfallCard) => ({
        manaCost: face.mana_cost ?? card.mana_cost ?? "",
        typeLine: face.type_line ?? card.type_line ?? "",
        colors: face.colors ?? card.colors ?? [],
    });
    const row = (face: ScryfallCard, index: number, url: string): CatalogueFace => {
        const printed = printedName(card, face === card ? undefined : face);
        return {
            ...base,
            ...display(face),
            face: index,
            name: face.name,
            ...(printed ? { printedName: printed } : {}),
            illustrationId: face.illustration_id ?? null,
            artist: face.artist ?? null,
            image: imagePath(card.id, index),
            imageVersion: imageVersion(url),
            url,
        };
    };

    if (card.image_uris?.[size]) return [row(card, 0, card.image_uris[size])];
    return ((card.card_faces ?? []) as ScryfallCard[])
        .map((face, index) => ({ face, index }))
        .filter(({ face }) => face.image_uris?.[size])
        .map(({ face, index }) => row(face, index, face.image_uris[size]));
}

/**
 * The face an `all_cards` printing in another language adds, its front.
 *
 * A placeholder image is the English artwork with "Localized Image Not Available" across it,
 * which would put an English picture under a foreign printing, so only real scans count.
 *
 * @param card the printing
 * @returns the face, or null when it has no scan
 */
export function languageFace(card: ScryfallCard): CatalogueFace | null {
    if (!SCANNED.has(card.image_status)) return null;
    const url: string | undefined = card.image_uris?.normal ?? card.card_faces?.[0]?.image_uris?.normal;
    if (!url) return null;
    const front = card.card_faces?.[0] ?? card;
    return {
        ...printing(card),
        oracleId: card.oracle_id,
        manaCost: front.mana_cost ?? "",
        typeLine: front.type_line ?? card.type_line ?? "",
        colors: front.colors ?? card.colors ?? [],
        face: 0,
        name: card.name,
        printedName: card.printed_name ?? front.printed_name ?? "",
        illustrationId: front.illustration_id ?? "",
        artist: card.artist ?? "",
        image: imagePath(card.id, 0),
        imageVersion: imageVersion(url),
        url,
    };
}
