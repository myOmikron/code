// PROTOTYPE — throwaway. The one view model all three fantasy variants draw from,
// so they disagree about layout and not about data.
//
// Logged in: the home loader's real numbers. Logged out (or no dev stack running):
// a made-up member, so the variants are not judged on an empty page.
import type {
    CollectionOverviewResponse,
    CollectionTotalsResponse,
    DeckOverviewResponse,
    FormatRulesResponse,
    ListWatchListAlarmsResponse,
    PublicDeckResponse,
} from "src/api/generated";
import { deckRuleZero, letters } from "src/utils/deck-rules";

export type RealmDeck = {
    id: string;
    name: string;
    format: string;
    commander: string | null;
    art: string | null;
    /** `object-position` that puts the picture's subject in a crop */
    artPos: string;
    colors: Array<string>;
    cards: number;
    target: number | null;
    priceCents: number;
    owner: string | null;
    href: string;
};

export type Realm = {
    /** Whether this is the made-up member */
    sample: boolean;
    name: string;
    decks: Array<RealmDeck>;
    lead: RealmDeck | null;
    rest: Array<RealmDeck>;
    cards: number;
    valueCents: number;
    collections: Array<{ id: string; name: string; cards: number; valueCents: number; href: string }>;
    alarms: Array<{ id: string; name: string; list: string; priceCents: number | null; href: string }>;
    fresh: Array<RealmDeck>;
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

/** Scryfall redirects this to the card's art crop, which spares the sample data any ids */
const art = (card: string) =>
    `https://api.scryfall.com/cards/named?exact=${encodeURIComponent(card)}&format=image&version=art_crop`;

const sampleDeck = (
    name: string,
    commander: string,
    colors: string,
    cards: number,
    priceCents: number,
    owner: string | null = null,
): RealmDeck => ({
    id: name,
    name,
    format: "Commander",
    commander,
    art: art(commander),
    artPos: "center 30%",
    colors: colors.split(""),
    cards,
    target: 100,
    priceCents,
    owner,
    href: owner === null ? "/decks" : "/global/decks",
});

const SAMPLE: Realm = {
    sample: true,
    name: "Elowen",
    decks: [],
    lead: sampleDeck("Atraxas Garten", "Atraxa, Praetors' Voice", "WUBG", 87, 41250),
    rest: [
        sampleDeck("Drachenhort", "The Ur-Dragon", "WUBRG", 100, 68990),
        sampleDeck("Feenreigen", "Alela, Artful Provocateur", "WUB", 100, 23480),
        sampleDeck("Pilzkönig", "Slimefoot, the Stowaway", "BG", 62, 8730),
        sampleDeck("Krenkos Meute", "Krenko, Mob Boss", "R", 100, 15260),
    ],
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
        sampleDeck("Eichhörnchen-Aufstand", "Chatterfang, Squirrel General", "BG", 100, 31200, "mira"),
        sampleDeck("Sturm der Zauberer", "Kess, Dissident Mage", "UBR", 100, 52100, "tobi"),
        sampleDeck("Elfenklingen", "Lathril, Blade of the Elves", "BG", 100, 12840, "junah"),
        sampleDeck("Feuergeist", "Niv-Mizzet, Parun", "UR", 99, 27660, "kasimir"),
    ],
};
SAMPLE.decks = [SAMPLE.lead!, ...SAMPLE.rest];

/** What the home loader read, in the shape the variants draw */
export function buildRealm(data: HomeData, formatName: (slug: string) => string): Realm {
    const { me, personal } = data;
    if (me === null || personal === null) return SAMPLE;

    const target = (overview: DeckOverviewResponse) =>
        deckRuleZero(overview.deck).deckSize ??
        data.formats.find((format) => format.slug === overview.deck.format)?.deck_size.cards ??
        null;

    const own = personal.decks.map((overview): RealmDeck => {
        const commander = overview.commanders[0];
        return {
            id: overview.deck.uuid,
            name: overview.deck.name,
            format: formatName(overview.deck.format),
            commander: overview.commanders.map((c) => c.name).join(" & ") || null,
            art: commander?.image_art_crop ?? commander?.image_normal ?? null,
            artPos: commander?.image_art_crop != null ? "center 30%" : "center 18%",
            colors: letters(
                overview.deck.allowed_color_identity ?? overview.commanders.map((c) => c.color_identity).join(""),
            ),
            cards: overview.cards,
            target: target(overview),
            priceCents: overview.price_eur_cents,
            owner: null,
            href: `/decks/${overview.deck.uuid}/cards`,
        };
    });

    const share = (deck: RealmDeck) => (deck.target ? Math.min(1, deck.cards / deck.target) : 1);
    const lead = [...own].filter((deck) => share(deck) < 1).sort((a, b) => share(b) - share(a))[0] ?? own[0] ?? null;

    return {
        sample: false,
        name: me.username,
        decks: own,
        lead,
        rest: own.filter((deck) => deck !== lead).slice(0, 4),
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
            commander: deck.commanders.map((c) => c.name).join(" & ") || null,
            art: deck.commanders[0]?.image_art_crop ?? deck.commanders[0]?.image_normal ?? null,
            artPos: deck.commanders[0]?.image_art_crop != null ? "center 30%" : "center 18%",
            colors: letters(deck.allowed_color_identity ?? deck.commanders.map((c) => c.color_identity).join("")),
            cards: deck.cards,
            target: null,
            priceCents: deck.price_eur_cents,
            owner: deck.owner ?? null,
            href: `/global/decks/${deck.uuid}/cards`,
        })),
    };
}

export const euro = (cents: number) =>
    new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" }).format(cents / 100);

export const count = (value: number) => new Intl.NumberFormat("de-DE").format(value);

/** How far a deck is, between zero and one */
export const share = (deck: RealmDeck) => (deck.target ? Math.min(1, deck.cards / deck.target) : 1);
