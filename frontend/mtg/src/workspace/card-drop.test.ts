import { describe, expect, it } from "vitest";
import type { DeckCardResponse, DeckZone, ListedEntryResponse } from "src/api/generated";
import { UNTAGGED } from "src/utils/deck-stats";
import type { Printing } from "src/utils/scryfall";
import { dropCard, effectOf } from "src/workspace/card-drop";
import type { DropPlace, HeldCard } from "src/workspace/card-drop";
import type { CollectionStore } from "src/workspace/collection/collection-store";
import type { NewCopies } from "src/workspace/deck/deck-content";
import type { DeckState, DeckStore } from "src/workspace/deck/deck-store";
import type { SubjectRef } from "src/workspace/subjects";
import type { TagReplacement } from "src/workspace/tag-replacement";

const deckRef = (id: string): SubjectRef => ({ kind: "deck", area: "own", id });

const entry = (extra: Partial<DeckCardResponse> = {}): DeckCardResponse => ({
    uuid: "e1",
    printing: "bolt",
    quantity: 4,
    zone: "Main",
    foil: true,
    tags: ["burn"],
    card: { name: "Lightning Bolt" } as DeckCardResponse["card"],
    ...extra,
});

const stack = (extra: Partial<ListedEntryResponse> = {}) =>
    ({
        uuid: "s1",
        printing: "bolt",
        quantity: 3,
        finish: "Etched",
        tags: ["mine"],
        card: { name: "Lightning Bolt" },
        ...extra,
    }) as ListedEntryResponse;

const hit = { id: "bolt", name: "Lightning Bolt", finishes: ["nonfoil"], priceEur: 1.5 } as unknown as Printing;
const fromSearch: HeldCard = { from: "search", printing: hit };
const fromDeck = (extra: Partial<DeckCardResponse> = {}): HeldCard => ({
    from: "deck",
    deck: deckRef("goblins"),
    entry: entry(extra),
    tab: "t1",
});
const fromCollection = (physicalDeck = false): HeldCard => ({
    from: "collection",
    collection: "binder",
    physicalDeck,
    entry: stack(),
    tab: "t2",
});
const deck = (id: string, zone: DeckZone = "Main", writable = true, aimed = true): DropPlace => ({
    to: "deck",
    deck: deckRef(id),
    name: id,
    zone,
    aimed,
    writable,
});
const collection = (id: string, physicalDeck = false): DropPlace => ({
    to: "collection",
    collection: id,
    name: id,
    physicalDeck,
});

const tag = (subject: SubjectRef, uuid: string, writable = true): DropPlace => ({
    to: "tag",
    subject,
    tag: uuid,
    name: uuid,
    writable,
});
const binderRef: SubjectRef = { kind: "collection", area: "own", id: "binder" };

/**
 * A card dragged out of the column of a tag
 *
 * @param card the card
 * @param uuid the tag
 * @param writable whether the reader may take that tag off
 *
 * @returns the card with its column
 */
const outOf = (card: HeldCard, uuid: string, writable = true): HeldCard =>
    ({ ...card, column: { tag: uuid, name: uuid, writable } }) as HeldCard;

/** Decks and collections that note what they are told */
class Shelves {
    told: Array<string> = [];
    watched = 0;
    fits = true;
    writes = true;
    replacement: TagReplacement = "replaced";
    state: DeckState = { status: "ready", deck: { format: "modern" }, cards: [entry()] } as unknown as DeckState;
    private listeners = new Set<() => void>();

    /**
     * What the decks say from now on
     *
     * @param state the state of every deck
     */
    become(state: DeckState) {
        this.state = state;
        for (const listener of [...this.listeners]) listener();
    }

    /**
     * An open deck
     *
     * @param id the deck
     *
     * @returns one that notes what it is told
     */
    private deck(id: string): DeckStore {
        const tell = (what: string) => void this.told.push(`${id}: ${what}`);
        const edit = {
            add: async ({ name }: Printing, { zone }: { zone: DeckZone }) => (
                tell(`add ${name} ${zone}`),
                { kind: "filed" }
            ),
            putCopies: async (copies: NewCopies) => (tell(`put ${JSON.stringify(copies)}`), true),
            moveTo: async (uuid: string, zone: DeckZone, quantity?: number) => (
                tell(`move ${quantity ?? "all"} ${uuid} ${zone}`),
                "moved"
            ),
            fits: async () => this.fits,
            toggleTag: async (uuid: string, one: string, on: boolean) => (
                tell(`tag ${uuid} ${one} ${on}`),
                this.writes
            ),
            replaceTag: async (uuid: string, before: string, after: string) => (
                tell(`replace ${uuid} ${before} ${after}`),
                this.replacement
            ),
        };
        return {
            getState: () => (this.state.status === "ready" ? { ...this.state, edit } : this.state),
            subscribe: (listener: () => void) => {
                this.listeners.add(listener);
                this.watched += 1;
                return () => {
                    this.listeners.delete(listener);
                    this.watched -= 1;
                };
            },
        } as unknown as DeckStore;
    }

    decks = { of: ({ id }: SubjectRef) => this.deck(id) };

    collections = {
        of: (id: string) =>
            ({
                id,
                find: () => stack({ quantity: 5 }),
                toggleTag: async (uuid: string, one: string, on: boolean) => (
                    this.told.push(`${id}: tag ${uuid} ${one} ${on}`),
                    this.writes
                ),
                replaceTag: async (uuid: string, before: string, after: string) => (
                    this.told.push(`${id}: replace ${uuid} ${before} ${after}`),
                    this.replacement
                ),
                file: async (copies: { printing: string; quantity: number }) => (
                    this.told.push(`${id}: file ${copies.quantity} ${copies.printing}`),
                    true
                ),
                moveTo: async (target: { id: string }, one: ListedEntryResponse, quantity: number) => (
                    this.told.push(`${id}: move ${quantity} ${one.uuid} to ${target.id}`),
                    "moved"
                ),
            }) as unknown as CollectionStore,
    };
}

describe("effectOf", () => {
    it("adds a hit to a deck and files it in a collection", () => {
        expect(effectOf(fromSearch, deck("goblins"))).toBe("add");
        expect(effectOf(fromSearch, collection("binder"))).toBe("file");
    });

    it("moves between the zones of a deck and copies to another deck", () => {
        expect(effectOf(fromDeck(), deck("goblins", "Side"))).toBe("move");
        expect(effectOf(fromDeck(), deck("goblins", "Main"))).toBeNull();
        expect(effectOf(fromDeck(), deck("elves"))).toBe("copy");
    });

    it("moves a card within its deck only where the reader aims at a zone", () => {
        const whole = (id: string) => deck(id, "Main", true, false);
        expect(effectOf(fromDeck({ zone: "Commander" }), whole("goblins"))).toBeNull();
        expect(effectOf(fromDeck({ zone: "Commander" }), whole("elves"))).toBe("copy");
        expect(effectOf(fromSearch, whole("goblins"))).toBe("add");
    });

    it("knows a deck by any of its doors", () => {
        const shared: DropPlace = {
            ...deck("goblins"),
            to: "deck",
            deck: { ...deckRef("goblins"), area: "collaborating" },
        } as DropPlace;
        expect(effectOf(fromDeck(), shared)).toBeNull();
    });

    it("lists a real card in a deck and moves it to another collection", () => {
        expect(effectOf(fromCollection(), deck("elves"))).toBe("copy");
        expect(effectOf(fromCollection(), collection("trades"))).toBe("move");
        expect(effectOf(fromCollection(), collection("binder"))).toBeNull();
    });

    it("leaves the cards of a Physical deck where they are", () => {
        expect(effectOf(fromCollection(true), collection("trades"))).toBeNull();
        expect(effectOf(fromCollection(), collection("goblins", true))).toBeNull();
        expect(effectOf(fromCollection(true), deck("elves"))).toBe("copy");
        expect(effectOf(fromSearch, collection("goblins", true))).toBeNull();
    });

    it("offers nothing without write access, nor for a card of a deck over a collection", () => {
        for (const card of [fromSearch, fromDeck(), fromCollection()])
            expect(effectOf(card, deck("elves", "Main", false))).toBeNull();
        expect(effectOf(fromDeck(), collection("binder"))).toBeNull();
    });

    it("adds a tag to a card of the same deck or collection", () => {
        expect(effectOf(fromDeck(), tag(deckRef("goblins"), "removal"))).toBe("add-tag");
        expect(effectOf(fromDeck(), tag({ ...deckRef("goblins"), area: "collaborating" }, "removal"))).toBe("add-tag");
        expect(effectOf(fromCollection(), tag(binderRef, "removal"))).toBe("add-tag");
        expect(effectOf(fromCollection(true), tag(binderRef, "removal"))).toBe("add-tag");
    });

    it("keeps a tag from hits, and from cards of another deck or collection", () => {
        for (const subject of [deckRef("goblins"), binderRef])
            expect(effectOf(fromSearch, tag(subject, "removal"))).toBeNull();
        expect(effectOf(fromDeck(), tag(deckRef("elves"), "removal"))).toBeNull();
        expect(effectOf(fromDeck(), tag({ ...binderRef, id: "goblins" }, "removal"))).toBeNull();
        expect(effectOf(fromCollection(), tag({ ...binderRef, id: "trades" }, "removal"))).toBeNull();
        expect(effectOf(fromCollection(), tag(deckRef("binder"), "removal"))).toBeNull();
    });

    it("adds no tag the card has already, nor one the reader may not assign", () => {
        expect(effectOf(fromDeck(), tag(deckRef("goblins"), "burn"))).toBeNull();
        expect(effectOf(fromCollection(), tag(binderRef, "mine"))).toBeNull();
        expect(effectOf(fromDeck(), tag(deckRef("goblins"), "removal", false))).toBeNull();
    });

    it("replaces the tag whose column the card comes from, also by one it has already", () => {
        expect(effectOf(outOf(fromDeck(), "burn"), tag(deckRef("goblins"), "removal"))).toBe("replace-tag");
        expect(effectOf(outOf(fromCollection(), "mine"), tag(binderRef, "removal"))).toBe("replace-tag");
        const both = fromDeck({ tags: ["burn", "removal"] });
        expect(effectOf(outOf(both, "burn"), tag(deckRef("goblins"), "removal"))).toBe("replace-tag");
        expect(effectOf(outOf(both, "burn"), tag(deckRef("goblins"), "burn"))).toBeNull();
    });

    it("takes a tag off only for a card out of its column", () => {
        expect(effectOf(outOf(fromDeck(), "burn"), tag(deckRef("goblins"), UNTAGGED))).toBe("take-off-tag");
        expect(effectOf(outOf(fromCollection(), "mine"), tag(binderRef, UNTAGGED))).toBe("take-off-tag");
        expect(effectOf(fromDeck(), tag(deckRef("goblins"), UNTAGGED))).toBeNull();
        expect(effectOf(fromDeck({ tags: [] }), tag(deckRef("goblins"), UNTAGGED))).toBeNull();
        expect(effectOf(outOf(fromDeck(), "burn"), tag(deckRef("elves"), UNTAGGED))).toBeNull();
        expect(effectOf(outOf(fromDeck(), "burn"), tag(deckRef("goblins"), UNTAGGED, false))).toBeNull();
    });

    it("leaves an Editor's card the Global tag it is dragged away from", () => {
        const card = outOf(fromDeck({ tags: ["burn", "local"] }), "burn", false);
        expect(effectOf(card, tag(deckRef("goblins"), "removal"))).toBe("add-tag");
        expect(effectOf(card, tag(deckRef("goblins"), "local"))).toBeNull();
        expect(effectOf(card, tag(deckRef("goblins"), UNTAGGED))).toBeNull();
    });
});

describe("dropCard", () => {
    it("adds one copy of a hit, also with all asked for", async () => {
        const shelves = new Shelves();
        expect(await dropCard(shelves, fromSearch, deck("elves", "Maybe"), true)).toEqual({
            kind: "added",
            outcome: { kind: "filed" },
        });
        expect(shelves.told).toEqual(["elves: add Lightning Bolt Maybe"]);
    });

    it("copies one card or all of them, with the finish and without the tags of the deck", async () => {
        const shelves = new Shelves();
        const { card } = entry();
        expect(await dropCard(shelves, fromDeck({ quantity: 2 }), deck("elves"), false)).toEqual({
            kind: "done",
            copies: 1,
        });
        expect(await dropCard(shelves, fromDeck({ quantity: 2 }), deck("elves"), true)).toEqual({
            kind: "done",
            copies: 4,
        });
        const put = (quantity: number) =>
            `elves: put ${JSON.stringify({ printing: "bolt", quantity, zone: "Main", foil: true, card })}`;
        expect(shelves.told).toEqual([put(1), put(4)]);
    });

    it("moves one card or all of them to another zone", async () => {
        const shelves = new Shelves();
        await dropCard(shelves, fromDeck(), deck("goblins", "Side"), false);
        expect(await dropCard(shelves, fromDeck(), deck("goblins", "Side"), true)).toEqual({ kind: "done", copies: 4 });
        expect(shelves.told).toEqual(["goblins: move 1 e1 Side", "goblins: move all e1 Side"]);
    });

    it("puts a tag on a card of a deck, whatever its number of copies", async () => {
        const shelves = new Shelves();
        const removal = tag(deckRef("goblins"), "removal");
        expect(await dropCard(shelves, fromDeck(), removal, false)).toEqual({ kind: "tagged" });
        expect(shelves.told).toEqual(["goblins: tag e1 removal true"]);
        expect(shelves.watched).toBe(0);
    });

    it("puts a tag on a card of a collection", async () => {
        const shelves = new Shelves();
        expect(await dropCard(shelves, fromCollection(), tag(binderRef, "removal"), false)).toEqual({ kind: "tagged" });
        expect(shelves.told).toEqual(["binder: tag s1 removal true"]);
    });

    it("says so when a tag was not written, and leaves foreign cards alone", async () => {
        const shelves = new Shelves();
        shelves.writes = false;
        for (const [card, subject] of [
            [fromDeck(), deckRef("goblins")],
            [fromCollection(), binderRef],
        ] as const)
            expect(await dropCard(shelves, card, tag(subject, "removal"), false)).toEqual({ kind: "failed" });
        shelves.told = [];
        expect(await dropCard(shelves, fromDeck(), tag(deckRef("elves"), "removal"), false)).toEqual({
            kind: "refused",
        });
        expect(await dropCard(shelves, fromSearch, tag(binderRef, "removal"), false)).toEqual({ kind: "refused" });
        expect(shelves.told).toEqual([]);
    });

    it("replaces a tag in a deck and in a collection", async () => {
        const shelves = new Shelves();
        const deckCard = outOf(fromDeck(), "burn");
        const stored = outOf(fromCollection(), "mine");
        expect(await dropCard(shelves, deckCard, tag(deckRef("goblins"), "removal"), false)).toEqual({
            kind: "tag-replaced",
        });
        expect(await dropCard(shelves, stored, tag(binderRef, "removal"), false)).toEqual({ kind: "tag-replaced" });
        expect(shelves.told).toEqual(["goblins: replace e1 burn removal", "binder: replace s1 mine removal"]);
        expect(shelves.watched).toBe(0);
    });

    it("tells a tag that could not be taken off from one that was not written at all", async () => {
        const shelves = new Shelves();
        const held = outOf(fromDeck(), "burn");
        shelves.replacement = "added";
        expect(await dropCard(shelves, held, tag(deckRef("goblins"), "removal"), false)).toEqual({
            kind: "tag-doubled",
        });
        shelves.replacement = "failed";
        expect(await dropCard(shelves, held, tag(deckRef("goblins"), "removal"), false)).toEqual({ kind: "failed" });
    });

    it("takes off only the tag whose column the card comes from", async () => {
        const shelves = new Shelves();
        const held = outOf(fromDeck({ tags: ["burn", "removal"] }), "burn");
        expect(await dropCard(shelves, held, tag(deckRef("goblins"), UNTAGGED), false)).toEqual({
            kind: "tag-taken-off",
        });
        expect(await dropCard(shelves, outOf(fromCollection(), "mine"), tag(binderRef, UNTAGGED), false)).toEqual({
            kind: "tag-taken-off",
        });
        expect(shelves.told).toEqual(["goblins: tag e1 burn false", "binder: tag s1 mine false"]);
    });

    it("lists a real card with its printing and finish, and leaves the collection alone", async () => {
        const shelves = new Shelves();
        await dropCard(shelves, fromCollection(), deck("elves", "Side"), true);
        expect(shelves.told).toHaveLength(1);
        expect(JSON.parse(shelves.told[0].replace("elves: put ", ""))).toMatchObject({
            printing: "bolt",
            quantity: 5,
            zone: "Side",
            foil: true,
            card: { name: "Lightning Bolt", legal_formats: ["modern"] },
        });
    });

    it("moves a real card, one copy or the whole stack", async () => {
        const shelves = new Shelves();
        await dropCard(shelves, fromCollection(), collection("trades"), false);
        await dropCard(shelves, fromCollection(), collection("trades"), true);
        expect(shelves.told).toEqual(["binder: move 1 s1 to trades", "binder: move 5 s1 to trades"]);
    });

    it("files a hit in a collection", async () => {
        const shelves = new Shelves();
        expect(await dropCard(shelves, fromSearch, collection("trades"), true)).toEqual({ kind: "done", copies: 1 });
        expect(shelves.told).toEqual(["trades: file 1 bolt"]);
    });

    it("asks the format before a card goes into a zone", async () => {
        const shelves = new Shelves();
        shelves.fits = false;
        expect(await dropCard(shelves, fromDeck(), deck("elves", "Commander"), false)).toEqual({ kind: "refused" });
        expect(shelves.told).toEqual([]);
    });

    it("reads a deck that no Tab shows first, and lets go of it afterwards", async () => {
        const shelves = new Shelves();
        const ready = shelves.state;
        shelves.become({ status: "loading" });
        const dropped = dropCard(shelves, fromSearch, deck("elves"), false);
        expect(shelves.watched).toBeGreaterThan(0);
        shelves.become(ready);
        expect(await dropped).toEqual({ kind: "added", outcome: { kind: "filed" } });
        expect(shelves.watched).toBe(0);
    });

    it("says so when the deck cannot be read", async () => {
        const shelves = new Shelves();
        shelves.become({ status: "failed" });
        expect(await dropCard(shelves, fromSearch, deck("elves"), false)).toEqual({ kind: "unreadable" });
    });
});
