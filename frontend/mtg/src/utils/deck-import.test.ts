import { beforeEach, describe, expect, it, vi } from "vitest";
import { Api } from "src/api/api";
import type { DeckCardResponse, DeckZone, PrintingLookupRequest, ResolvedPrintingResponse } from "src/api/generated";
import { importDecklist } from "src/utils/deck-import";
import { resolveLookups } from "src/utils/printing-catalog";

vi.mock("src/api/api", () => ({
    Api: {
        decks: {
            cards: { import: vi.fn(), list: vi.fn() },
            collection: { attach: vi.fn() },
            sourcing: { fill: vi.fn() },
        },
    },
}));
vi.mock("src/utils/printing-catalog", () => ({ resolveLookups: vi.fn() }));

/** The finishes the catalog answers per card name */
const FINISHES: Record<string, Array<string>> = {
    "Sol Ring": ["nonfoil", "foil"],
    "Arcane Signet": ["nonfoil", "foil"],
    "Command Tower": ["nonfoil", "etched"],
    "Foil Only": ["foil"],
    "Plain Only": ["nonfoil"],
};

/**
 * What the catalog answers for a lookup, with only what the import reads
 *
 * Filed as foil the way the service decides it: asked for and made with a
 * sheen, or never made without one.
 *
 * @param lookup the lookup
 *
 * @returns the printing
 */
function placed(lookup: PrintingLookupRequest): ResolvedPrintingResponse {
    const name = lookup.name ?? "";
    const where = lookup.set_code === undefined ? "default" : `${lookup.set_code}-${lookup.collector_number}`;
    const finishes = FINISHES[name] ?? ["nonfoil"];
    const shiny = finishes.some((finish) => finish === "foil" || finish === "etched");
    const foil = shiny && (lookup.foil === true || !finishes.includes("nonfoil"));
    return { id: `${name}@${where}`, name, finishes, foil } as ResolvedPrintingResponse;
}

beforeEach(() => {
    vi.mocked(resolveLookups).mockReset();
    vi.mocked(resolveLookups).mockImplementation(async (lookups) => lookups.map(placed));
    vi.mocked(Api.decks.cards.import).mockReset();
    vi.mocked(Api.decks.cards.import).mockResolvedValue({ added: 0 } as never);
    holding([]);
});

/**
 * Lets the deck hold these Deck entries before the import
 *
 * @param entries each entry's card name, printing, zone and whether it is foil
 */
function holding(entries: Array<{ name: string; printing: string; zone: DeckZone; foil?: boolean }>) {
    const cards = entries.map(
        ({ name, printing, zone, foil = false }, index) =>
            ({
                uuid: `entry-${index}`,
                printing,
                zone,
                foil,
                quantity: 1,
                tags: [],
                card: { name },
            }) as unknown as DeckCardResponse,
    );
    vi.mocked(Api.decks.cards.list).mockReset();
    vi.mocked(Api.decks.cards.list).mockResolvedValue({ cards, tags: [] });
}

/**
 * Imports a decklist and answers the cards it sent
 *
 * @param text the pasted list
 *
 * @returns the cards of the import request
 */
async function imported(text: string) {
    await importDecklist("deck", text);
    return vi.mocked(Api.decks.cards.import).mock.calls[0]?.[1].cards;
}

describe("importDecklist", () => {
    it("files a card named alone as non-foil when its printing exists without foil", async () => {
        expect(await imported("1 Sol Ring")).toEqual([{ printing: "Sol Ring@default", quantity: 1, zone: "Main" }]);
    });

    it("files a card named alone as foil when its printing exists only in foil", async () => {
        expect(await imported("1 Foil Only")).toEqual([
            { printing: "Foil Only@default", quantity: 1, zone: "Main", foil: true },
        ]);
    });

    it("keeps a foil marker's set and number in the lookup and files the card as foil", async () => {
        const cards = await imported("1 Arcane Signet (ELD) 331 *F*\n1 Command Tower (CMR) 350 *E*");

        expect(vi.mocked(resolveLookups).mock.calls[0]?.[0]).toEqual([
            { name: "Arcane Signet", set_code: "ELD", collector_number: "331", foil: true },
            { name: "Command Tower", set_code: "CMR", collector_number: "350", foil: true },
        ]);
        expect(cards).toEqual([
            { printing: "Arcane Signet@ELD-331", quantity: 1, zone: "Main", foil: true },
            { printing: "Command Tower@CMR-350", quantity: 1, zone: "Main", foil: true },
        ]);
    });

    it("asks the catalog for a foil printing of a card named alone with a foil marker", async () => {
        const cards = await imported("1 Sol Ring *F*\n1 Arcane Signet");

        expect(vi.mocked(resolveLookups).mock.calls[0]?.[0]).toEqual([
            { name: "Sol Ring", foil: true },
            { name: "Arcane Signet" },
        ]);
        expect(cards).toEqual([
            { printing: "Sol Ring@default", quantity: 1, zone: "Main", foil: true },
            { printing: "Arcane Signet@default", quantity: 1, zone: "Main" },
        ]);
    });

    it("files a foil marker as non-foil when the card was never made in foil", async () => {
        expect(await imported("1 Plain Only *F*")).toEqual([
            { printing: "Plain Only@default", quantity: 1, zone: "Main" },
        ]);
    });

    it("joins the printing a card named alone already has in the zone", async () => {
        holding([{ name: "Sol Ring", printing: "Sol Ring@CMR-472", zone: "Main" }]);

        expect(await imported("1 Sol Ring")).toEqual([{ printing: "Sol Ring@CMR-472", quantity: 1, zone: "Main" }]);
    });

    it("keeps the printing a row names by set and number when the zone holds another", async () => {
        holding([{ name: "Sol Ring", printing: "Sol Ring@CMR-472", zone: "Main" }]);

        expect(await imported("1 Sol Ring (C21) 263")).toEqual([
            { printing: "Sol Ring@C21-263", quantity: 1, zone: "Main" },
        ]);
    });

    it("does not join an entry of the card in another zone", async () => {
        holding([{ name: "Sol Ring", printing: "Sol Ring@CMR-472", zone: "Side" }]);

        expect(await imported("1 Sol Ring")).toEqual([{ printing: "Sol Ring@default", quantity: 1, zone: "Main" }]);
    });

    it("joins a foil row only to a foil entry of the card", async () => {
        holding([{ name: "Sol Ring", printing: "Sol Ring@CMR-472", zone: "Main" }]);
        expect(await imported("1 Sol Ring *F*")).toEqual([
            { printing: "Sol Ring@default", quantity: 1, zone: "Main", foil: true },
        ]);

        vi.mocked(Api.decks.cards.import).mockClear();
        holding([{ name: "Sol Ring", printing: "Sol Ring@C21-263", zone: "Main", foil: true }]);
        expect(await imported("1 Sol Ring *F*")).toEqual([
            { printing: "Sol Ring@C21-263", quantity: 1, zone: "Main", foil: true },
        ]);
    });

    it("joins nothing when the import replaces what the deck holds", async () => {
        holding([{ name: "Sol Ring", printing: "Sol Ring@CMR-472", zone: "Main" }]);

        await importDecklist("deck", "1 Sol Ring", { replace: true });

        expect(vi.mocked(Api.decks.cards.import).mock.calls[0]?.[1].cards).toEqual([
            { printing: "Sol Ring@default", quantity: 1, zone: "Main" },
        ]);
    });
});
