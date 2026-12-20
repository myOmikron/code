// PROTOTYPE — throwaway. The view models every Arcana variant draws from, so the
// variants disagree about layout and not about data. Real loader data where there
// is some, made-up data where the page would otherwise be empty.
import type {
    CollectionOverviewResponse,
    CollectionTotalsResponse,
    DeckCardResponse,
    DeckFolderResponse,
    DeckOverviewResponse,
    DeckResponse,
    DeckZone,
    FormatRulesResponse,
    ListWatchListAlarmsResponse,
    PublicDeckResponse,
} from "src/api/generated";
import { deckRuleZero, letters } from "src/utils/deck-rules";

// ───────────────────────────── shared bits ─────────────────────────────

export const euro = (cents: number) =>
    new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" }).format(cents / 100);

export const count = (value: number) => new Intl.NumberFormat("de-DE").format(value);

/**
 * Direct image urls of every card the sample data names, looked up once through
 * Scryfall's collection endpoint. Going through `api.scryfall.com/cards/named`
 * per image ran into Scryfall's rate limit after a page or two, and that limit
 * then also blocked the builder's search.
 */
const SAMPLE_IMAGES: Record<string, [string, string]> = {
    "Atraxa, Praetors' Voice": [
        "https://cards.scryfall.io/art_crop/front/d/0/d0d33d52-3d28-4635-b985-51e126289259.jpg",
        "https://cards.scryfall.io/normal/front/d/0/d0d33d52-3d28-4635-b985-51e126289259.jpg",
    ],
    "The Ur-Dragon": [
        "https://cards.scryfall.io/art_crop/front/1/0/10d42b35-844f-4a64-9981-c6118d45e826.jpg",
        "https://cards.scryfall.io/normal/front/1/0/10d42b35-844f-4a64-9981-c6118d45e826.jpg",
    ],
    "Alela, Artful Provocateur": [
        "https://cards.scryfall.io/art_crop/front/a/b/abc9e41e-fd03-4b6f-8f44-17ba94fa44f5.jpg",
        "https://cards.scryfall.io/normal/front/a/b/abc9e41e-fd03-4b6f-8f44-17ba94fa44f5.jpg",
    ],
    "Slimefoot, the Stowaway": [
        "https://cards.scryfall.io/art_crop/front/c/b/cb12173d-3afb-4e8b-b612-fa7737a8c6c2.jpg",
        "https://cards.scryfall.io/normal/front/c/b/cb12173d-3afb-4e8b-b612-fa7737a8c6c2.jpg",
    ],
    "Krenko, Mob Boss": [
        "https://cards.scryfall.io/art_crop/front/8/2/824b2d73-2151-4e5e-9f05-8f63e2bdcaa9.jpg",
        "https://cards.scryfall.io/normal/front/8/2/824b2d73-2151-4e5e-9f05-8f63e2bdcaa9.jpg",
    ],
    "Brago, King Eternal": [
        "https://cards.scryfall.io/art_crop/front/0/a/0ac3fb08-741a-49e5-9fae-b26819677d24.jpg",
        "https://cards.scryfall.io/normal/front/0/a/0ac3fb08-741a-49e5-9fae-b26819677d24.jpg",
    ],
    "Kessig Flamebreather": [
        "https://cards.scryfall.io/art_crop/front/3/0/303ad78a-b02a-44dc-afe6-7f95781a5062.jpg",
        "https://cards.scryfall.io/normal/front/3/0/303ad78a-b02a-44dc-afe6-7f95781a5062.jpg",
    ],
    "Meren of Clan Nel Toth": [
        "https://cards.scryfall.io/art_crop/front/5/0/508b1442-bf2c-4ad6-9bcf-bd894e081ab6.jpg",
        "https://cards.scryfall.io/normal/front/5/0/508b1442-bf2c-4ad6-9bcf-bd894e081ab6.jpg",
    ],
    "Rhystic Study": [
        "https://cards.scryfall.io/art_crop/front/9/f/9f37c5b6-a59c-45cd-9a99-e9357fe9ea1b.jpg",
        "https://cards.scryfall.io/normal/front/9/f/9f37c5b6-a59c-45cd-9a99-e9357fe9ea1b.jpg",
    ],
    "Smothering Tithe": [
        "https://cards.scryfall.io/art_crop/front/8/6/861b5889-0183-4bee-afeb-a4b2aa700a8e.jpg",
        "https://cards.scryfall.io/normal/front/8/6/861b5889-0183-4bee-afeb-a4b2aa700a8e.jpg",
    ],
    "Cyclonic Rift": [
        "https://cards.scryfall.io/art_crop/front/d/f/dfb7c4b9-f2f4-4d4e-baf2-86551c8150fe.jpg",
        "https://cards.scryfall.io/normal/front/d/f/dfb7c4b9-f2f4-4d4e-baf2-86551c8150fe.jpg",
    ],
    "Chatterfang, Squirrel General": [
        "https://cards.scryfall.io/art_crop/front/1/7/1785cf85-1ac0-4246-9b89-1a8221a8e1b2.jpg",
        "https://cards.scryfall.io/normal/front/1/7/1785cf85-1ac0-4246-9b89-1a8221a8e1b2.jpg",
    ],
    "Kess, Dissident Mage": [
        "https://cards.scryfall.io/art_crop/front/e/8/e83e6d7a-3af0-4955-8004-2310f051e306.jpg",
        "https://cards.scryfall.io/normal/front/e/8/e83e6d7a-3af0-4955-8004-2310f051e306.jpg",
    ],
    "Lathril, Blade of the Elves": [
        "https://cards.scryfall.io/art_crop/front/8/d/8d4e5480-a287-4a25-b855-a26dae555b1c.jpg",
        "https://cards.scryfall.io/normal/front/8/d/8d4e5480-a287-4a25-b855-a26dae555b1c.jpg",
    ],
    "Niv-Mizzet, Parun": [
        "https://cards.scryfall.io/art_crop/front/8/6/86c5c337-d25f-4c3e-9762-09ed0c2d36d7.jpg",
        "https://cards.scryfall.io/normal/front/8/6/86c5c337-d25f-4c3e-9762-09ed0c2d36d7.jpg",
    ],
    "Sol Ring": [
        "https://cards.scryfall.io/art_crop/front/f/c/fc817e07-c1f3-469f-9cf7-0945dea7400f.jpg",
        "https://cards.scryfall.io/normal/front/f/c/fc817e07-c1f3-469f-9cf7-0945dea7400f.jpg",
    ],
    "Arcane Signet": [
        "https://cards.scryfall.io/art_crop/front/7/9/795df2ee-fbfc-4961-852c-e3ec50cc52da.jpg",
        "https://cards.scryfall.io/normal/front/7/9/795df2ee-fbfc-4961-852c-e3ec50cc52da.jpg",
    ],
    "Swords to Plowshares": [
        "https://cards.scryfall.io/art_crop/front/4/6/4645eebf-c9fc-4ee7-b646-61dc1205b4b0.jpg",
        "https://cards.scryfall.io/normal/front/4/6/4645eebf-c9fc-4ee7-b646-61dc1205b4b0.jpg",
    ],
    Counterspell: [
        "https://cards.scryfall.io/art_crop/front/4/f/4f616706-ec97-4923-bb1e-11a69fbaa1f8.jpg",
        "https://cards.scryfall.io/normal/front/4/f/4f616706-ec97-4923-bb1e-11a69fbaa1f8.jpg",
    ],
    "Demonic Tutor": [
        "https://cards.scryfall.io/art_crop/front/a/2/a24b4cb6-cebb-428b-8654-74347a6a8d63.jpg",
        "https://cards.scryfall.io/normal/front/a/2/a24b4cb6-cebb-428b-8654-74347a6a8d63.jpg",
    ],
    Cultivate: [
        "https://cards.scryfall.io/art_crop/front/a/7/a78f5d3f-74d6-4ec1-89c4-e24639d3f4ba.jpg",
        "https://cards.scryfall.io/normal/front/a/7/a78f5d3f-74d6-4ec1-89c4-e24639d3f4ba.jpg",
    ],
    "Deepglow Skate": [
        "https://cards.scryfall.io/art_crop/front/6/f/6fb36f7b-6d31-413d-8392-ae4f8ca3c0c4.jpg",
        "https://cards.scryfall.io/normal/front/6/f/6fb36f7b-6d31-413d-8392-ae4f8ca3c0c4.jpg",
    ],
    "Evolution Sage": [
        "https://cards.scryfall.io/art_crop/front/1/d/1d58d08d-cd62-416d-8d8e-7d9c56d5c4da.jpg",
        "https://cards.scryfall.io/normal/front/1/d/1d58d08d-cd62-416d-8d8e-7d9c56d5c4da.jpg",
    ],
    "Tekuthal, Inquiry Dominus": [
        "https://cards.scryfall.io/art_crop/front/2/d/2d389264-e2d2-4589-9636-faa11fe46710.jpg",
        "https://cards.scryfall.io/normal/front/2/d/2d389264-e2d2-4589-9636-faa11fe46710.jpg",
    ],
    "Vorinclex, Monstrous Raider": [
        "https://cards.scryfall.io/art_crop/front/9/2/92613468-205e-488b-930d-11908477e9f8.jpg",
        "https://cards.scryfall.io/normal/front/9/2/92613468-205e-488b-930d-11908477e9f8.jpg",
    ],
    "Karn's Bastion": [
        "https://cards.scryfall.io/art_crop/front/2/2/22017ec2-3552-4865-af76-dba042b141f5.jpg",
        "https://cards.scryfall.io/normal/front/2/2/22017ec2-3552-4865-af76-dba042b141f5.jpg",
    ],
    "Vraska, Golgari Queen": [
        "https://cards.scryfall.io/art_crop/front/a/3/a36d3ea7-0f18-4865-b47b-755673db065e.jpg",
        "https://cards.scryfall.io/normal/front/a/3/a36d3ea7-0f18-4865-b47b-755673db065e.jpg",
    ],
    "Tamiyo's Safekeeping": [
        "https://cards.scryfall.io/art_crop/front/f/d/fd4b7ee2-de65-4288-872d-486065a4f226.jpg",
        "https://cards.scryfall.io/normal/front/f/d/fd4b7ee2-de65-4288-872d-486065a4f226.jpg",
    ],
    "Doubling Season": [
        "https://cards.scryfall.io/art_crop/front/f/2/f2c4f80e-84a0-463b-82c3-5c6503809351.jpg",
        "https://cards.scryfall.io/normal/front/f/2/f2c4f80e-84a0-463b-82c3-5c6503809351.jpg",
    ],
    "Command Tower": [
        "https://cards.scryfall.io/art_crop/front/a/7/a73297d2-580c-4174-a427-265f6916d09f.jpg",
        "https://cards.scryfall.io/normal/front/a/7/a73297d2-580c-4174-a427-265f6916d09f.jpg",
    ],
    "Breeding Pool": [
        "https://cards.scryfall.io/art_crop/front/6/3/63e4dc07-c742-41bd-8301-861637908fd1.jpg",
        "https://cards.scryfall.io/normal/front/6/3/63e4dc07-c742-41bd-8301-861637908fd1.jpg",
    ],
    Forest: [
        "https://cards.scryfall.io/art_crop/front/2/e/2e781bfd-f8cb-4d20-b977-4359f3a21311.jpg",
        "https://cards.scryfall.io/normal/front/2/e/2e781bfd-f8cb-4d20-b977-4359f3a21311.jpg",
    ],
    Island: [
        "https://cards.scryfall.io/art_crop/front/1/3/1335d293-3dd2-4f13-bd2c-22181f4528ee.jpg",
        "https://cards.scryfall.io/normal/front/1/3/1335d293-3dd2-4f13-bd2c-22181f4528ee.jpg",
    ],
    Plains: [
        "https://cards.scryfall.io/art_crop/front/0/9/09ac862f-0a51-44dd-b86f-9412b8218b13.jpg",
        "https://cards.scryfall.io/normal/front/0/9/09ac862f-0a51-44dd-b86f-9412b8218b13.jpg",
    ],
    Swamp: [
        "https://cards.scryfall.io/art_crop/front/b/2/b233b117-9369-45c1-80c5-cc857386b6be.jpg",
        "https://cards.scryfall.io/normal/front/b/2/b233b117-9369-45c1-80c5-cc857386b6be.jpg",
    ],
    "Grim Flayer": [
        "https://cards.scryfall.io/art_crop/front/b/2/b29e5af4-feb6-485a-a631-bfc42fa1b13a.jpg",
        "https://cards.scryfall.io/normal/front/b/2/b29e5af4-feb6-485a-a631-bfc42fa1b13a.jpg",
    ],
    "Inexorable Tide": [
        "https://cards.scryfall.io/art_crop/front/4/0/40441345-23ca-47e4-b349-bd13d986e41e.jpg",
        "https://cards.scryfall.io/normal/front/4/0/40441345-23ca-47e4-b349-bd13d986e41e.jpg",
    ],
    "Toxrill, the Corrosive": [
        "https://cards.scryfall.io/art_crop/front/8/4/84e64f38-b1f3-47cd-8cfb-a4861369aca3.jpg",
        "https://cards.scryfall.io/normal/front/8/4/84e64f38-b1f3-47cd-8cfb-a4861369aca3.jpg",
    ],
};

/**
 * @param card a card's English name
 * @param version which crop
 * @returns the picture: from the table above, else through the API's redirect
 */
export const scry = (card: string, version: "art_crop" | "normal" | "small" = "art_crop") =>
    SAMPLE_IMAGES[card]?.[version === "art_crop" ? 0 : 1] ??
    `https://api.scryfall.com/cards/named?exact=${encodeURIComponent(card)}&format=image&version=${version}`;

export type ArcanaDeck = {
    id: string;
    name: string;
    /** Format label, already translated */
    format: string;
    formatSlug: string;
    commander: string | null;
    /** Art crop of the (first) commander, if any */
    art: string | null;
    /** The (first) commander as the whole card, if any */
    card: string | null;
    colors: Array<string>;
    cards: number;
    /** The size the deck is built towards, `null` when the format has none */
    target: number | null;
    priceCents: number;
    owner: string | null;
    folder: string | null;
    updated: string | null;
    /** Where the deck's builder is; the variants append `?variant=` themselves */
    href: string;
};

/** How far a deck is, between zero and one */
export const share = (deck: ArcanaDeck) => (deck.target ? Math.min(1, deck.cards / deck.target) : 1);

const sampleDeck = (
    name: string,
    commander: string,
    colors: string,
    cards: number,
    priceCents: number,
    extra: Partial<ArcanaDeck> = {},
): ArcanaDeck => ({
    id: name,
    name,
    format: "Commander",
    formatSlug: "commander",
    commander,
    art: scry(commander),
    card: scry(commander, "normal"),
    colors: colors.split(""),
    cards,
    target: 100,
    priceCents,
    owner: null,
    folder: null,
    updated: null,
    // The sample deck has no uuid; the builder route draws the sample deck for it
    href: "/decks/sample/cards",
    ...extra,
});

export const SAMPLE_DECKS: Array<ArcanaDeck> = [
    sampleDeck("Atraxas Garten", "Atraxa, Praetors' Voice", "WUBG", 87, 41250, { folder: "Gebaut" }),
    sampleDeck("Drachenhort", "The Ur-Dragon", "WUBRG", 100, 68990, { folder: "Gebaut" }),
    sampleDeck("Feenreigen", "Alela, Artful Provocateur", "WUB", 100, 23480, { folder: "Gebaut" }),
    sampleDeck("Pilzkönig", "Slimefoot, the Stowaway", "BG", 62, 8730, { folder: "Ideen" }),
    sampleDeck("Krenkos Meute", "Krenko, Mob Boss", "R", 100, 15260, { folder: "Ideen" }),
    sampleDeck("Spiegelsaal", "Brago, King Eternal", "WU", 41, 12100, { folder: "Ideen" }),
    sampleDeck("Mono-Rot Pauper", "Kessig Flamebreather", "R", 60, 1840, {
        format: "Pauper",
        formatSlug: "pauper",
        commander: null,
        art: scry("Kessig Flamebreather"),
        card: scry("Kessig Flamebreather", "normal"),
        target: 60,
    }),
    sampleDeck("Grabräuber", "Meren of Clan Nel Toth", "BG", 100, 19870),
];

// ───────────────────────────── home ─────────────────────────────

export type ArcanaHome = {
    /** Whether this is the made-up member */
    sample: boolean;
    name: string;
    decks: Array<ArcanaDeck>;
    /** The deck closest to done that is not done yet */
    lead: ArcanaDeck | null;
    cards: number;
    valueCents: number;
    collections: Array<{ id: string; name: string; cards: number; valueCents: number; href: string }>;
    alarms: Array<{ id: string; name: string; list: string; priceCents: number | null; href: string }>;
    /** Freshly published decks of other players */
    fresh: Array<ArcanaDeck>;
};

export type HomeData = {
    me: { username: string } | null;
    community: { decks: Array<PublicDeckResponse> } | null;
    formats: Array<FormatRulesResponse>;
    personal: {
        decks: Array<DeckOverviewResponse>;
        collections: Array<CollectionOverviewResponse>;
        totals: CollectionTotalsResponse;
        alarms: ListWatchListAlarmsResponse;
    } | null;
};

const SAMPLE_HOME: ArcanaHome = {
    sample: true,
    name: "Elowen",
    decks: SAMPLE_DECKS,
    lead: SAMPLE_DECKS[0],
    cards: 4312,
    valueCents: 128450,
    collections: [
        { id: "a", name: "Hauptsammlung", cards: 4044, valueCents: 119300, href: "/collections" },
        { id: "b", name: "Tauschordner", cards: 268, valueCents: 9150, href: "/collections" },
    ],
    alarms: [
        { id: "1", name: "Rhystic Study", list: "Wunschliste", priceCents: 3850, href: "/watch-lists" },
        { id: "2", name: "Smothering Tithe", list: "Wunschliste", priceCents: 2190, href: "/watch-lists" },
        { id: "3", name: "Cyclonic Rift", list: "Für den Drachenhort", priceCents: 2475, href: "/watch-lists" },
    ],
    fresh: [
        sampleDeck("Eichhörnchen-Aufstand", "Chatterfang, Squirrel General", "BG", 100, 31200, { owner: "mira" }),
        sampleDeck("Sturm der Zauberer", "Kess, Dissident Mage", "UBR", 100, 52100, { owner: "tobi" }),
        sampleDeck("Elfenklingen", "Lathril, Blade of the Elves", "BG", 100, 12840, { owner: "junah" }),
        sampleDeck("Feuergeist", "Niv-Mizzet, Parun", "UR", 99, 27660, { owner: "kasimir" }),
    ],
};

const targetOf = (deck: DeckResponse, formats: Array<FormatRulesResponse>) =>
    deckRuleZero(deck).deckSize ?? formats.find((format) => format.slug === deck.format)?.deck_size.cards ?? null;

const fromOverview = (
    overview: DeckOverviewResponse,
    formats: Array<FormatRulesResponse>,
    formatName: (slug: string) => string,
    folders: Array<DeckFolderResponse> = [],
): ArcanaDeck => {
    const commander = overview.commanders[0];
    return {
        id: overview.deck.uuid,
        name: overview.deck.name,
        format: formatName(overview.deck.format),
        formatSlug: overview.deck.format,
        commander: overview.commanders.map((c) => c.name).join(" & ") || null,
        art: commander?.image_art_crop ?? commander?.image_normal ?? null,
        card: commander?.image_normal ?? null,
        colors: letters(
            overview.deck.allowed_color_identity ?? overview.commanders.map((c) => c.color_identity).join(""),
        ),
        cards: overview.cards,
        target: targetOf(overview.deck, formats),
        priceCents: overview.price_eur_cents,
        owner: null,
        folder: folders.find((folder) => folder.uuid === overview.deck.folder)?.name ?? null,
        updated: overview.deck.created_at,
        href: `/decks/${overview.deck.uuid}/cards`,
    };
};

/** What the home loader read, in the shape the variants draw */
export function buildHome(data: HomeData, formatName: (slug: string) => string): ArcanaHome {
    const { me, personal } = data;
    if (me === null || personal === null) return SAMPLE_HOME;

    const own = personal.decks.map((overview) => fromOverview(overview, data.formats, formatName));
    const lead = [...own].filter((deck) => share(deck) < 1).sort((a, b) => share(b) - share(a))[0] ?? own[0] ?? null;

    return {
        sample: false,
        name: me.username,
        decks: own,
        lead,
        cards: personal.totals.cards,
        valueCents: personal.totals.price_eur_cents,
        collections: personal.collections.map((overview) => ({
            id: overview.collection.uuid,
            name: overview.collection.name,
            cards: overview.cards,
            valueCents: overview.price_eur_cents,
            href: `/collections/${overview.collection.uuid}`,
        })),
        alarms: personal.alarms.alarms.map((alarm) => ({
            id: alarm.entry,
            name: alarm.name,
            list: alarm.watch_list_name,
            priceCents: alarm.triggered_price_cents ?? null,
            href: `/watch-lists/${alarm.watch_list}`,
        })),
        fresh: (data.community?.decks ?? []).slice(0, 4).map((deck) => ({
            id: deck.uuid,
            name: deck.name,
            format: formatName(deck.format),
            formatSlug: deck.format,
            commander: deck.commanders.map((c) => c.name).join(" & ") || null,
            art: deck.commanders[0]?.image_art_crop ?? deck.commanders[0]?.image_normal ?? null,
            card: deck.commanders[0]?.image_normal ?? null,
            colors: letters(deck.allowed_color_identity ?? deck.commanders.map((c) => c.color_identity).join("")),
            cards: deck.cards,
            target: null,
            priceCents: deck.price_eur_cents,
            owner: deck.owner ?? null,
            folder: null,
            updated: null,
            href: `/global/decks/${deck.uuid}/cards`,
        })),
    };
}

// ───────────────────────────── deck overview ─────────────────────────────

export type ArcanaShelf = { name: string; decks: Array<ArcanaDeck> };

export type ArcanaDecks = {
    sample: boolean;
    decks: Array<ArcanaDeck>;
    /** The decks by the shelf they are filed on; the unfiled ones close the list */
    shelves: Array<ArcanaShelf>;
    /** Every format that occurs, for filters */
    formats: Array<string>;
    cards: number;
    valueCents: number;
};

export type DecksData = {
    decks: Array<DeckOverviewResponse>;
    formats: Array<FormatRulesResponse>;
    folders: Array<DeckFolderResponse>;
};

/** What the deck list loader read, in the shape the variants draw */
export function buildDecks(data: DecksData, formatName: (slug: string) => string): ArcanaDecks {
    const sample = data.decks.length === 0;
    const decks = sample
        ? SAMPLE_DECKS
        : data.decks.map((overview) => fromOverview(overview, data.formats, formatName, data.folders));
    const names = [...new Set(decks.map((deck) => deck.folder).filter((name): name is string => name !== null))];
    const shelves = [
        ...names.map((name) => ({ name, decks: decks.filter((deck) => deck.folder === name) })),
        { name: "Ohne Regal", decks: decks.filter((deck) => deck.folder === null) },
    ].filter((shelf) => shelf.decks.length > 0);
    return {
        sample,
        decks,
        shelves,
        formats: [...new Set(decks.map((deck) => deck.format))],
        cards: decks.reduce((sum, deck) => sum + deck.cards, 0),
        valueCents: decks.reduce((sum, deck) => sum + deck.priceCents, 0),
    };
}

// ───────────────────────────── deck builder ─────────────────────────────

/** The card types a deck list is broken up by, in this order */
export const CARD_TYPES = [
    "Commander",
    "Creature",
    "Planeswalker",
    "Instant",
    "Sorcery",
    "Artifact",
    "Enchantment",
    "Battle",
    "Land",
] as const;
export type CardType = (typeof CARD_TYPES)[number];

export const TYPE_LABEL: Record<CardType, string> = {
    Commander: "Kommandeur",
    Creature: "Kreaturen",
    Planeswalker: "Planeswalker",
    Instant: "Spontanzauber",
    Sorcery: "Hexereien",
    Artifact: "Artefakte",
    Enchantment: "Verzauberungen",
    Battle: "Schlachten",
    Land: "Länder",
};

export type ArcanaCard = {
    /** The slot, or for a search result the card's name */
    id: string;
    name: string;
    quantity: number;
    zone: DeckZone;
    type: CardType;
    typeLine: string;
    manaValue: number;
    /** Mana symbols, e.g. `["2", "U", "U"]` — `/card-symbols/<symbol>.svg` draws each */
    cost: Array<string>;
    colors: Array<string>;
    image: string | null;
    priceCents: number;
};

export type ArcanaBuild = {
    sample: boolean;
    deck: ArcanaDeck;
    description: string | null;
    cards: Array<ArcanaCard>;
};

export type BuildData = {
    deck: DeckResponse;
    formats: Array<FormatRulesResponse>;
    cards: Array<DeckCardResponse>;
};

/** `{2}{U/B}` → `["2", "UB"]` */
export const symbols = (cost: string) => [...cost.matchAll(/\{([^}]+)\}/g)].map((match) => match[1].replace("/", ""));

export const typeOf = (typeLine: string, zone: DeckZone): CardType => {
    if (zone === "Commander") return "Commander";
    const front = typeLine.split("//")[0];
    // Order matters: an artifact creature is counted as a creature, a land creature as a land
    for (const type of ["Land", "Creature", "Planeswalker", "Battle", "Instant", "Sorcery", "Artifact", "Enchantment"])
        if (front.includes(type)) return type as CardType;
    return "Artifact";
};

const sampleCard = (
    name: string,
    typeLine: string,
    cost: string,
    quantity = 1,
    priceCents = 150,
    zone: DeckZone = "Main",
): ArcanaCard => {
    const pips = symbols(cost);
    return {
        id: name,
        name,
        quantity,
        zone,
        type: typeOf(typeLine, zone),
        typeLine,
        manaValue: pips.reduce((sum, pip) => sum + (/^\d+$/.test(pip) ? Number(pip) : pip === "X" ? 0 : 1), 0),
        cost: pips,
        colors: [...new Set(pips.flatMap((pip) => pip.split("")).filter((c) => "WUBRG".includes(c)))],
        image: scry(name, "normal"),
        priceCents,
    };
};

/** A handful of cards so the search column is never empty, and the sample deck */
export const SAMPLE_CARDS: Array<ArcanaCard> = [
    sampleCard(
        "Atraxa, Praetors' Voice",
        "Legendary Creature — Phyrexian Angel Horror",
        "{G}{W}{U}{B}",
        1,
        2490,
        "Commander",
    ),
    sampleCard("Sol Ring", "Artifact", "{1}", 1, 180),
    sampleCard("Arcane Signet", "Artifact", "{2}", 1, 60),
    sampleCard("Rhystic Study", "Enchantment", "{2}{U}", 1, 3850),
    sampleCard("Swords to Plowshares", "Instant", "{W}", 1, 220),
    sampleCard("Counterspell", "Instant", "{U}{U}", 1, 130),
    sampleCard("Demonic Tutor", "Sorcery", "{1}{B}", 1, 2980),
    sampleCard("Cultivate", "Sorcery", "{2}{G}", 1, 40),
    sampleCard("Deepglow Skate", "Creature — Fish", "{4}{U}", 1, 510),
    sampleCard("Evolution Sage", "Creature — Elf Druid", "{2}{G}", 1, 70),
    sampleCard("Tekuthal, Inquiry Dominus", "Legendary Creature — Phyrexian Horror", "{2}{U}{U}", 1, 360),
    sampleCard("Vorinclex, Monstrous Raider", "Legendary Creature — Phyrexian Troll", "{4}{G}{G}", 1, 2210),
    sampleCard("Karn's Bastion", "Land", "", 1, 90),
    sampleCard("Vraska, Golgari Queen", "Legendary Planeswalker — Vraska", "{2}{B}{G}", 1, 120),
    sampleCard("Tamiyo's Safekeeping", "Instant", "{G}", 1, 30),
    sampleCard("Doubling Season", "Enchantment", "{4}{G}", 1, 3990),
    sampleCard("Command Tower", "Land", "", 1, 30),
    sampleCard("Breeding Pool", "Land — Forest Island", "", 1, 1290),
    sampleCard("Forest", "Basic Land — Forest", "", 7, 10),
    sampleCard("Island", "Basic Land — Island", "", 7, 10),
    sampleCard("Plains", "Basic Land — Plains", "", 5, 10),
    sampleCard("Swamp", "Basic Land — Swamp", "", 6, 10),
    sampleCard("Grim Flayer", "Creature — Human Warrior", "{B}{G}", 1, 40),
    sampleCard("Inexorable Tide", "Enchantment", "{3}{U}{U}", 1, 760),
    sampleCard("Toxrill, the Corrosive", "Legendary Creature — Phyrexian Slug Horror", "{5}{B}{B}", 1, 890),
];

/** What the builder's loaders read, in the shape the variants draw */
export function buildBuild(data: BuildData | null, formatName: (slug: string) => string): ArcanaBuild {
    if (data === null || data.cards.length === 0) {
        return {
            sample: true,
            deck: SAMPLE_DECKS[0],
            description: "Proliferieren, bis der Tisch kippt. Gift ist ein Plan, kein Zufall.",
            cards: SAMPLE_CARDS,
        };
    }
    const cards = data.cards
        .filter((slot) => slot.card != null)
        .map((slot): ArcanaCard => {
            const card = slot.card!;
            return {
                id: slot.uuid,
                name: card.name,
                quantity: slot.quantity,
                zone: slot.zone,
                type: typeOf(card.type_line, slot.zone),
                typeLine: card.type_line,
                manaValue: card.mana_value,
                cost: symbols(card.mana_cost),
                colors: letters(card.color_identity),
                image: card.image_normal ?? card.image_small ?? null,
                priceCents: ((slot.foil ? card.price_eur_foil_cents : card.price_eur_cents) ?? 0) * slot.quantity,
            };
        });
    const commanders = cards.filter((card) => card.zone === "Commander");
    const inDeck = cards.filter((card) => card.zone === "Main" || card.zone === "Commander");
    return {
        sample: false,
        deck: {
            id: data.deck.uuid,
            name: data.deck.name,
            format: formatName(data.deck.format),
            formatSlug: data.deck.format,
            commander: commanders.map((card) => card.name).join(" & ") || null,
            // The art crop is not in the slot, so the variants take the normal image
            art: commanders[0]?.image ?? null,
            card: commanders[0]?.image ?? null,
            colors: letters(
                data.deck.allowed_color_identity ?? commanders.map((card) => card.colors.join("")).join(""),
            ),
            cards: inDeck.reduce((sum, card) => sum + card.quantity, 0),
            target: targetOf(data.deck, data.formats),
            priceCents: cards.reduce((sum, card) => sum + card.priceCents, 0),
            owner: null,
            folder: null,
            updated: data.deck.created_at,
            href: `/decks/${data.deck.uuid}/cards`,
        },
        description: data.deck.description ?? null,
        cards,
    };
}
