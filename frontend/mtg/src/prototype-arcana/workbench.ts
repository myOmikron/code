// PROTOTYPE — throwaway. The builder's behaviour, shared by its variants so they
// only disagree about looks: the deck lives in memory (nothing is written back),
// the search asks Scryfall directly.
import { useEffect, useMemo, useState } from "react";
import { CARD_TYPES, SAMPLE_CARDS, symbols, typeOf } from "./data";
import type { ArcanaBuild, ArcanaCard, CardType } from "./data";

export type Workbench = {
    cards: Array<ArcanaCard>;
    /** Main deck and command zone by type, empty types left out */
    groups: Array<{ type: CardType; cards: Array<ArcanaCard>; count: number }>;
    /** Cards in deck proper and command zone */
    total: number;
    valueCents: number;
    /** Nonland cards per mana value, index 7 holds 7 and more */
    curve: Array<number>;
    /** Coloured mana symbols in the costs, per colour */
    devotion: Record<"W" | "U" | "B" | "R" | "G", number>;
    add: (card: ArcanaCard) => void;
    /** Takes one copy away; the last copy takes the slot with it */
    remove: (id: string) => void;
    /** The card the pointer rests on, for a preview */
    hovered: ArcanaCard | null;
    setHovered: (card: ArcanaCard | null) => void;
    query: string;
    setQuery: (query: string) => void;
    results: Array<ArcanaCard>;
    searching: boolean;
};

type ScryfallCard = {
    name: string;
    type_line: string;
    mana_cost?: string;
    cmc: number;
    color_identity: Array<string>;
    image_uris?: { normal: string };
    card_faces?: Array<{ image_uris?: { normal: string }; mana_cost?: string }>;
    prices?: { eur?: string | null };
};

const fromScryfall = (card: ScryfallCard): ArcanaCard => ({
    id: card.name,
    name: card.name,
    quantity: 1,
    zone: "Main",
    type: typeOf(card.type_line, "Main"),
    typeLine: card.type_line,
    manaValue: card.cmc,
    cost: symbols(card.mana_cost ?? card.card_faces?.[0]?.mana_cost ?? ""),
    colors: card.color_identity,
    image: card.image_uris?.normal ?? card.card_faces?.[0]?.image_uris?.normal ?? null,
    priceCents: Math.round(Number(card.prices?.eur ?? 0) * 100),
});

export function useWorkbench(build: ArcanaBuild): Workbench {
    const [cards, setCards] = useState(build.cards);
    const [hovered, setHovered] = useState<ArcanaCard | null>(null);
    const [query, setQuery] = useState("");
    const [results, setResults] = useState<Array<ArcanaCard>>(SAMPLE_CARDS.filter((card) => card.zone === "Main"));
    const [searching, setSearching] = useState(false);

    useEffect(() => {
        if (query.trim().length < 2) {
            setResults(SAMPLE_CARDS.filter((card) => card.zone === "Main"));
            return;
        }
        const abort = new AbortController();
        const timer = setTimeout(() => {
            setSearching(true);
            fetch(`https://api.scryfall.com/cards/search?order=edhrec&q=${encodeURIComponent(query)}`, {
                signal: abort.signal,
            })
                .then((response) => (response.ok ? response.json() : { data: [] }))
                .then((body: { data: Array<ScryfallCard> }) => setResults(body.data.slice(0, 30).map(fromScryfall)))
                .catch(() => undefined)
                .finally(() => setSearching(false));
        }, 300);
        return () => {
            clearTimeout(timer);
            abort.abort();
        };
    }, [query]);

    const derived = useMemo(() => {
        const inDeck = cards.filter((card) => card.zone === "Main" || card.zone === "Commander");
        const curve = Array.from({ length: 8 }, () => 0);
        const devotion = { W: 0, U: 0, B: 0, R: 0, G: 0 };
        for (const card of inDeck) {
            if (card.type !== "Land") curve[Math.min(7, Math.floor(card.manaValue))] += card.quantity;
            for (const pip of card.cost)
                for (const color of pip.split(""))
                    if (color in devotion) devotion[color as keyof typeof devotion] += card.quantity;
        }
        return {
            groups: CARD_TYPES.map((type) => {
                const of = inDeck.filter((card) => card.type === type).sort((a, b) => a.manaValue - b.manaValue);
                return { type, cards: of, count: of.reduce((sum, card) => sum + card.quantity, 0) };
            }).filter((group) => group.count > 0),
            total: inDeck.reduce((sum, card) => sum + card.quantity, 0),
            valueCents: cards.reduce((sum, card) => sum + card.priceCents, 0),
            curve,
            devotion,
        };
    }, [cards]);

    return {
        cards,
        ...derived,
        add: (card) =>
            setCards((now) => {
                const there = now.find((slot) => slot.name === card.name && slot.zone === "Main");
                if (there)
                    return now.map((slot) =>
                        slot === there
                            ? { ...slot, quantity: slot.quantity + 1, priceCents: slot.priceCents + card.priceCents }
                            : slot,
                    );
                return [...now, { ...card, id: `${card.name}-${now.length}`, quantity: 1, zone: "Main" }];
            }),
        remove: (id) =>
            setCards((now) =>
                now.flatMap((slot) => {
                    if (slot.id !== id) return [slot];
                    if (slot.quantity <= 1) return [];
                    const each = slot.priceCents / slot.quantity;
                    return [{ ...slot, quantity: slot.quantity - 1, priceCents: slot.priceCents - each }];
                }),
            ),
        hovered,
        setHovered,
        query,
        setQuery,
        results,
        searching,
    };
}
