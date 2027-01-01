import { QueryClient } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { DeckCardResponse, DeckResponse, DeckRole, DeckTagResponse } from "src/api/generated";
import type { Printing } from "src/utils/scryfall";
import type { DeckContent } from "src/workspace/deck/deck-content";
import type { DeckWrites } from "src/workspace/deck/deck-source";
import { DeckStore } from "src/workspace/deck/deck-store";
import type { NewCopies } from "src/workspace/deck/deck-content";
import type { OpenDeck } from "src/workspace/deck/deck-store";

const printing = (name: string, extra: Partial<Printing> = {}): Printing =>
    ({
        id: name,
        name,
        typeLine: "Artifact",
        oracleText: "",
        colorIdentity: [],
        finishes: ["nonfoil", "foil"],
        legalities: { commander: "legal" },
        priceEur: null,
        priceEurFoil: null,
        ...extra,
    }) as unknown as Printing;

const legend = (name: string, oracleText = "") =>
    printing(name, { typeLine: "Legendary Creature — Goblin", oracleText });

const entry = (name: string, extra: Partial<DeckCardResponse> = {}): DeckCardResponse => ({
    uuid: `entry-${name}`,
    printing: name,
    quantity: 1,
    zone: "Main",
    foil: false,
    tags: [],
    card: { name } as DeckCardResponse["card"],
    ...extra,
});

/** The server with one deck: it keeps alike Deck entries as one and can hold back or refuse its answers */
class Server {
    cards: Array<DeckCardResponse> = [];
    tags: Array<DeckTagResponse> = [];
    deck: DeckResponse;
    gone = false;
    refuse: string | null = null;
    calls: Array<string> = [];
    before: Array<Array<DeckCardResponse>> = [];
    private gate: Promise<void> = Promise.resolve();
    private count = 0;

    /**
     * Starts empty
     *
     * @param role the reader's role
     * @param format the deck's format
     */
    constructor(role: DeckRole | null, format: string) {
        this.deck = {
            uuid: "d1",
            name: "Krenko",
            format,
            role,
            bracket: null,
            folder: null,
            can_undo: false,
            can_redo: false,
        } as unknown as DeckResponse;
    }

    /** @returns lets the answers through that are held back from now on */
    hold(): () => void {
        let release = () => undefined as void;
        this.gate = new Promise((done) => (release = done));
        return release;
    }

    /**
     * Notes a request and answers it, unless it is held back or refused
     *
     * @param name what the request is called
     * @param work what it does
     */
    private async call(name: string, work: () => void = () => undefined) {
        this.calls.push(name);
        await this.gate;
        if (this.refuse === name) {
            this.refuse = null;
            throw new Error("refused");
        }
        work();
    }

    /**
     * Applies a change to the cards as a Deck change
     *
     * @param work the change
     */
    private record(work: () => void) {
        this.before.push(structuredClone(this.cards));
        work();
        this.deck = { ...this.deck, can_undo: true, can_redo: false };
    }

    /**
     * Files copies, into an alike Deck entry where there is one
     *
     * @param request the copies
     *
     * @returns the Deck entry
     */
    private put(request: Pick<NewCopies, "printing" | "quantity" | "zone"> & { foil?: boolean | null }) {
        const foil = request.foil ?? false;
        const found = this.cards.find(
            (slot) => slot.printing === request.printing && slot.zone === request.zone && slot.foil === foil,
        );
        const next = { ...entry(request.printing), ...request, foil, uuid: found?.uuid ?? `real-${++this.count}` };
        next.quantity += found?.quantity ?? 0;
        next.tags = found?.tags ?? [];
        this.cards = [...this.cards.filter((slot) => slot !== found), next];
        return { ...next, card: null, tags: [] };
    }

    read = async (): Promise<DeckContent | null> => {
        this.calls.push("read");
        await this.gate;
        if (this.refuse === "read") throw new Error("refused");
        if (this.gone) return null;
        const { deck, cards, tags } = structuredClone({ deck: this.deck, cards: this.cards, tags: this.tags });
        return { deck, member: deck.role == null ? null : deck, cards, tags };
    };

    writes: DeckWrites = {
        add: async (request) => {
            let answer = entry("none");
            await this.call("add", () => this.record(() => (answer = this.put(request))));
            return answer;
        },
        update: (uuid, request) =>
            this.call(`update ${uuid}`, () =>
                this.record(() => {
                    this.cards = this.cards.flatMap((slot) => {
                        if (slot.uuid !== uuid) return [slot];
                        const next = { ...slot, ...request } as DeckCardResponse;
                        return next.quantity < 1 ? [] : [next];
                    });
                }),
            ),
        remove: (uuid) =>
            this.call(`remove ${uuid}`, () =>
                this.record(() => (this.cards = this.cards.filter((slot) => slot.uuid !== uuid))),
            ),
        swap: async (uuid, request) => {
            let answer = entry("none");
            await this.call("swap", () =>
                this.record(() => {
                    const going = this.cards.find((slot) => slot.uuid === uuid)!;
                    this.cards = this.cards.filter((slot) => slot !== going);
                    if (going.quantity > request.quantity)
                        this.cards.push({ ...going, quantity: going.quantity - request.quantity });
                    answer = this.put({ ...request, zone: going.zone });
                }),
            );
            return answer;
        },
        move: async (uuid, { quantity, zone }) => {
            let answer = entry("none");
            await this.call(`move ${quantity} ${uuid} ${zone}`, () =>
                this.record(() => {
                    const going = this.cards.find((slot) => slot.uuid === uuid)!;
                    this.cards = this.cards.map((slot) =>
                        slot === going ? { ...going, quantity: going.quantity - quantity } : slot,
                    );
                    answer = this.put({ ...going, quantity, zone });
                    this.cards = this.cards.map((slot) =>
                        slot.uuid === answer.uuid ? { ...slot, tags: going.tags } : slot,
                    );
                }),
            );
            return answer;
        },
        fill: (requests) =>
            this.call("import", () => this.record(() => requests.forEach((request) => this.put(request)))),
        assignTag: (uuid, tag, on) =>
            this.call(on ? "tag" : "untag", () => {
                this.cards = this.cards.map((slot) =>
                    slot.uuid === uuid
                        ? { ...slot, tags: [...slot.tags.filter((one) => one !== tag), ...(on ? [tag] : [])] }
                        : slot,
                );
            }),
        createTag: (request) =>
            this.call("create tag", () => this.tags.push({ ...request, uuid: request.name, deck: "d1" })),
        updateTag: (tag, request) =>
            this.call("update tag", () => {
                this.tags = this.tags.map((one) => (one.uuid === tag ? { ...one, ...request } : one));
            }),
        deleteTag: (tag) =>
            this.call("delete tag", () => {
                this.tags = this.tags.filter((one) => one.uuid !== tag);
            }),
        setBracket: (bracket) => this.call("bracket", () => (this.deck = { ...this.deck, bracket })),
        setFolder: (folder) => this.call("folder", () => (this.deck = { ...this.deck, folder })),
        undo: async () => {
            await this.call("undo", () => (this.cards = this.before.pop() ?? []));
            this.deck = { ...this.deck, can_undo: this.before.length > 0, can_redo: true };
            return { can_undo: this.deck.can_undo, can_redo: true };
        },
        redo: async () => {
            await this.call("redo");
            return { can_undo: true, can_redo: false };
        },
        reset: () => this.call("reset", () => (this.cards = [])),
        setCheckpoint: () => this.call("checkpoint"),
        removeCheckpoint: () => this.call("no checkpoint"),
    };
}

let known: Array<Printing>;

/**
 * Opens the server's deck and waits for its first reading
 *
 * @param server the server
 * @param client what caches the readings
 *
 * @returns the store and what it shows
 */
async function open(server: Server, client = new QueryClient({ defaultOptions: { queries: { retry: false } } })) {
    const store = new DeckStore({
        key: "member:d1",
        source: { read: server.read, writes: server.writes },
        client,
        catalog: {
            resolve: async (ids) => new Map(known.filter((one) => ids.includes(one.id)).map((one) => [one.id, one])),
            search: async (name) => known.filter((one) => one.name === name),
        },
    });
    const close = store.subscribe(() => undefined);
    await vi.waitFor(() => expect(store.getState().status).not.toBe("loading"));
    const deck = () => {
        const state = store.getState();
        if (state.status !== "ready") throw new Error(`the deck is ${state.status}`);
        return state as OpenDeck;
    };
    const shown = () => deck().cards.map((slot) => `${slot.quantity} ${slot.card?.name} ${slot.zone}`);
    const saved = () => vi.waitFor(() => expect(deck().saving).toBe(false));
    return { store, client, close, deck, shown, saved, edit: () => deck().edit!, own: () => deck().own! };
}

beforeEach(() => {
    known = [];
});

describe("watching a deck", () => {
    it("tells what the server has, never what is only on its way", async () => {
        const server = new Server("Owner", "commander");
        server.cards = [entry("Sol Ring")];
        const { store, edit, saved } = await open(server);
        const seen: Array<string> = [];
        const stop = store.watch(({ cards }) => seen.push(cards.map((slot) => `${slot.quantity} ${slot.uuid}`).join()));
        expect(seen).toEqual(["1 entry-Sol Ring"]);

        const release = server.hold();
        void edit().add(printing("Opt"), { zone: "Main" });
        expect(seen).toHaveLength(1);
        release();
        await vi.waitFor(() => expect(seen.at(-1)).toBe("1 entry-Sol Ring,1 real-1"));

        server.refuse = "update entry-Sol Ring";
        await edit().setQuantity("entry-Sol Ring", 9);
        await saved();
        expect(seen.some((cards) => cards.includes("9"))).toBe(false);

        stop();
        const count = seen.length;
        await edit().remove("entry-Sol Ring");
        await saved();
        expect(seen).toHaveLength(count);
    });

    it("does not have it read by itself", async () => {
        const server = new Server("Owner", "commander");
        const { store, close } = await open(server);
        close();
        const reads = server.calls.length;
        store.watch(() => undefined);
        await new Promise((done) => setTimeout(done, 20));
        expect(server.calls).toHaveLength(reads);
    });
});

describe("opening a deck", () => {
    it("reads it once for everybody who shows it", async () => {
        const server = new Server("Owner", "commander");
        server.cards = [entry("Sol Ring")];
        const { store, shown } = await open(server);
        store.subscribe(() => undefined);
        expect(shown()).toEqual(["1 Sol Ring Main"]);
        expect(server.calls).toEqual(["read"]);
    });

    it("tells a deck that is gone from one that could not be read, which can be tried again", async () => {
        const gone = new Server("Owner", "commander");
        gone.gone = true;
        expect((await open(gone)).store.getState().status).toBe("gone");

        const broken = new Server("Owner", "commander");
        broken.refuse = "read";
        const { store } = await open(broken);
        expect(store.getState().status).toBe("failed");
        broken.refuse = null;
        await store.reload();
        expect(store.getState().status).toBe("ready");
    });

    it("reads it again when a Tab opens it later", async () => {
        const server = new Server("Owner", "commander");
        const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } });
        const { store, close, shown } = await open(server, client);
        close();
        server.cards = [entry("Opt")];
        store.subscribe(() => undefined);
        await vi.waitFor(() => expect(shown()).toEqual(["1 Opt Main"]));
    });

    it("hands out what the reader's role allows", async () => {
        const owner = (await open(new Server("Owner", "commander"))).deck();
        const editor = (await open(new Server("Editor", "commander"))).deck();
        const viewer = (await open(new Server("Viewer", "commander"))).deck();
        const stranger = (await open(new Server(null, "commander"))).deck();
        const offered = [owner, editor, viewer, stranger].map(({ edit, own }) => [edit !== null, own !== null]);
        expect(offered).toEqual([
            [true, true],
            [true, false],
            [false, false],
            [false, false],
        ]);
    });
});

describe("changing a deck", () => {
    it("shows the change before the server has answered, to everybody at once", async () => {
        const server = new Server("Owner", "modern");
        server.cards = [entry("Sol Ring")];
        const { store, edit, shown, saved, deck } = await open(server);
        const seen: Array<number> = [];
        store.subscribe(() => seen.push(deck().cards[0]?.quantity ?? 0));

        const release = server.hold();
        const written = edit().setQuantity("entry-Sol Ring", 3);
        expect(shown()).toEqual(["3 Sol Ring Main"]);
        expect(seen).toContain(3);
        expect(deck().saving).toBe(true);
        expect(deck().canUndo).toBe(true);

        release();
        expect(await written).toBe(true);
        await saved();
        expect(shown()).toEqual(["3 Sol Ring Main"]);
    });

    it("takes a refused change back and goes on with the next", async () => {
        const server = new Server("Owner", "modern");
        server.cards = [entry("Sol Ring"), entry("Opt")];
        const { edit, shown, saved } = await open(server);
        server.refuse = "update entry-Sol Ring";
        const refused = edit().setQuantity("entry-Sol Ring", 3);
        const written = edit().setQuantity("entry-Opt", 2);
        expect(await refused).toBe(false);
        expect(shown()).toEqual(["1 Sol Ring Main", "2 Opt Main"]);
        expect(await written).toBe(true);
        await saved();
        expect(shown()).toEqual(["1 Sol Ring Main", "2 Opt Main"]);
    });

    it("writes one after another and reads back once at the end", async () => {
        const server = new Server("Owner", "modern");
        server.cards = [entry("Sol Ring")];
        const { edit, saved } = await open(server);
        server.calls = [];
        void edit().setQuantity("entry-Sol Ring", 2);
        void edit().setQuantity("entry-Sol Ring", 3);
        await edit().setQuantity("entry-Sol Ring", 4);
        await saved();
        await vi.waitFor(() => expect(server.calls.at(-1)).toBe("read"));
        expect(server.calls).toEqual([
            "update entry-Sol Ring",
            "update entry-Sol Ring",
            "update entry-Sol Ring",
            "read",
        ]);
        expect(server.cards[0]?.quantity).toBe(4);
    });

    it("lets a card be changed that the server has not taken in yet", async () => {
        const server = new Server("Owner", "modern");
        const { edit, deck, shown, saved } = await open(server);
        const release = server.hold();
        void edit().add(printing("Opt"), { zone: "Main" });
        expect(shown()).toEqual(["1 Opt Main"]);
        const changed = edit().setQuantity(deck().cards[0]!.uuid, 4);
        expect(shown()).toEqual(["4 Opt Main"]);
        release();
        expect(await changed).toBe(true);
        await saved();
        expect(shown()).toEqual(["4 Opt Main"]);
        expect(server.cards).toMatchObject([{ uuid: "real-1", quantity: 4 }]);
    });

    it("does not write to a card the server refused", async () => {
        const server = new Server("Owner", "modern");
        const { edit, deck, shown } = await open(server);
        server.refuse = "add";
        const added = edit().add(printing("Opt"), { zone: "Main" });
        const changed = edit().setQuantity(deck().cards[0]!.uuid, 4);
        expect(await added).toEqual({ kind: "failed" });
        expect(await changed).toBe(false);
        expect(shown()).toEqual([]);
        expect(server.calls.some((call) => call.startsWith("update"))).toBe(false);
    });

    it("keeps an added card at its count when the deck is read in between", async () => {
        const server = new Server("Owner", "modern");
        const { edit, client, shown, saved } = await open(server);
        await edit().add(printing("Opt"), { zone: "Main" });
        await client.invalidateQueries();
        await saved();
        expect(shown()).toEqual(["1 Opt Main"]);
    });

    it("keeps a written change when reading back fails", async () => {
        const server = new Server("Owner", "modern");
        server.cards = [entry("Opt")];
        const { store, edit, shown, saved } = await open(server);
        server.refuse = "read";
        await edit().setQuantity("entry-Opt", 3);
        await saved();
        expect(shown()).toEqual(["3 Opt Main"]);
        server.refuse = null;
        server.cards = [entry("Opt", { quantity: 1 })];
        await store.reload();
        expect(shown()).toEqual(["1 Opt Main"]);
    });

    it("reads everything derived from the deck and the deck lists again", async () => {
        vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"], shouldAdvanceTime: true });
        const server = new Server("Owner", "modern");
        server.cards = [entry("Opt")];
        const { client, edit, saved } = await open(server);
        client.setQueryData(["workspace", "deck", "member:d1", "values"], 1);
        client.setQueryData(["workspace", "deck", "member:d2", "values"], 1);
        client.setQueryData(["workspace", "decks", "own"], []);
        const stale = (...key: Array<string>) => client.getQueryState(["workspace", ...key])?.isInvalidated;
        await edit().setQuantity("entry-Opt", 3);
        await saved();
        await vi.waitFor(() => expect(stale("deck", "member:d1", "values")).toBe(true));
        expect(stale("deck", "member:d2", "values")).toBe(false);
        await vi.advanceTimersByTimeAsync(2000);
        expect(stale("decks", "own")).toBe(true);
        vi.useRealTimers();
    });
});

describe("adding a card", () => {
    it("raises the count of the printing that is in, or of any printing where that is asked", async () => {
        const server = new Server("Owner", "modern");
        server.cards = [entry("opt-old", { card: { name: "Opt" } as DeckCardResponse["card"] })];
        const { edit, shown } = await open(server);
        const hit = printing("Opt", { id: "opt-new" });
        await edit().add(hit, { zone: "Main", anyPrinting: true });
        expect(shown()).toEqual(["2 Opt Main"]);
        await edit().add(hit, { zone: "Main" });
        expect(shown()).toEqual(["2 Opt Main", "1 Opt Main"]);
    });

    it("takes the foil copy of a printing that was only made foil", async () => {
        const server = new Server("Owner", "modern");
        const { edit } = await open(server);
        await edit().add(printing("Opt", { finishes: ["foil"] }), { zone: "Main" });
        expect(server.cards[0]?.foil).toBe(true);
    });

    it("refuses a commander that cannot be one", async () => {
        const server = new Server("Owner", "commander");
        const { edit, shown } = await open(server);
        expect(await edit().add(printing("Opt"), { zone: "Commander" })).toEqual({ kind: "refused" });
        expect(shown()).toEqual([]);
    });

    it("lets the first legend lead an empty Commander deck, but not the second", async () => {
        const server = new Server("Owner", "commander");
        known = [legend("Krenko"), legend("Purphoros")];
        const { edit, shown, saved } = await open(server);
        const [first, second] = await Promise.all([
            edit().add(legend("Krenko"), { zone: "Main" }),
            edit().add(legend("Purphoros"), { zone: "Main" }),
        ]);
        expect(first).toMatchObject({ kind: "led", joins: null, partner: null });
        expect(second).toEqual({ kind: "filed" });
        await saved();
        expect(shown()).toEqual(["1 Krenko Commander", "1 Purphoros Main"]);
    });

    it("lets a card that pairs join the one commander", async () => {
        const server = new Server("Owner", "commander");
        known = [legend("Thrasios", "Partner")];
        server.cards = [entry("Thrasios", { zone: "Commander" })];
        const { edit, shown } = await open(server);
        expect(await edit().add(legend("Tymna", "Partner"), { zone: "Main" })).toMatchObject({
            kind: "led",
            joins: "Thrasios",
        });
        expect(shown()).toEqual(["1 Thrasios Commander", "1 Tymna Commander"]);
    });

    it("brings the partner a commander names", async () => {
        const server = new Server("Owner", "commander");
        known = [legend("Regna", "Partner with Krav"), legend("Krav", "Partner with Regna")];
        const { edit, shown } = await open(server);
        const outcome = await edit().add(known[0]!, { zone: "Main" });
        expect(outcome).toMatchObject({ kind: "led", partner: "Krav", entries: ["real-1", "real-2"] });
        expect(shown()).toEqual(["1 Regna Commander", "1 Krav Commander"]);
    });
});

describe("the ways to edit a Deck entry", () => {
    it("removes one and restores it with its finish and tags", async () => {
        const server = new Server("Owner", "modern");
        server.tags = [{ uuid: "ramp", deck: null }] as unknown as Array<DeckTagResponse>;
        server.cards = [entry("Opt", { quantity: 3, foil: true, tags: ["ramp"] })];
        const { edit, deck, shown, saved } = await open(server);
        const [before] = deck().cards;
        await edit().remove("entry-Opt");
        expect(shown()).toEqual([]);
        await edit().restore(before!);
        await saved();
        expect(server.cards).toMatchObject([{ printing: "Opt", quantity: 3, foil: true, tags: ["ramp"] }]);
        expect(deck().cards).toMatchObject([{ quantity: 3, foil: true, tags: ["ramp"] }]);
    });

    it("takes a filled card out again before the server's cards were read", async () => {
        const server = new Server("Owner", "modern");
        const { edit, deck, shown, saved } = await open(server);
        const release = server.hold();
        void edit().fill([{ printing: "Opt", quantity: 2, zone: "Main", foil: false, card: null }]);
        const removed = edit().remove(deck().cards[0]!.uuid);
        release();
        expect(await removed).toBe(true);
        expect(shown()).toEqual([]);
        await saved();
        expect(server.cards).toEqual([]);
    });

    it("changes a filled card while the server's cards are read", async () => {
        const server = new Server("Owner", "modern");
        const { edit, deck, saved } = await open(server);
        await edit().fill([{ printing: "Opt", quantity: 2, zone: "Main", foil: false, card: null }]);
        const changed = edit().setQuantity(deck().cards[0]!.uuid, 3);
        expect(await changed).toBe(true);
        await saved();
        expect(server.cards).toMatchObject([{ printing: "Opt", quantity: 3 }]);
    });

    it("restores one for an Editor, who may only put the tags of the deck itself back", async () => {
        const server = new Server("Editor", "modern");
        server.tags = [
            { uuid: "theirs", deck: null },
            { uuid: "local", deck: "d1" },
        ] as unknown as Array<DeckTagResponse>;
        server.cards = [entry("Opt", { tags: ["theirs", "local", "deleted"] })];
        const { edit, deck, saved } = await open(server);
        const assignTag = server.writes.assignTag;
        server.writes.assignTag = async (uuid, tag, on) => {
            if (tag !== "local") throw new Error("refused");
            await assignTag(uuid, tag, on);
        };
        const [before] = deck().cards;
        await edit().remove("entry-Opt");
        expect(await edit().restore(before!)).toBe(true);
        await saved();
        expect(server.cards).toMatchObject([{ printing: "Opt", tags: ["local"] }]);
    });

    it("moves one to a zone the format has, the command zone only for a card that can lead", async () => {
        const server = new Server("Owner", "commander");
        known = [legend("Krenko"), printing("Opt")];
        server.cards = [entry("Krenko"), entry("Opt")];
        const { edit, shown } = await open(server);
        expect(await edit().moveTo("entry-Opt", "Commander")).toBe("refused");
        expect(await edit().moveTo("entry-Opt", "Side")).toBe("refused");
        expect(await edit().moveTo("entry-Opt", "Maybe")).toBe("moved");
        expect(await edit().moveTo("entry-Krenko", "Commander")).toBe("moved");
        expect(shown()).toEqual(["1 Krenko Commander", "1 Opt Maybe"]);
    });

    it("moves some copies of a card to another zone as one Deck change, with their tags", async () => {
        const server = new Server("Owner", "modern");
        server.cards = [entry("Opt", { quantity: 4, tags: ["draw"] })];
        const { edit, own, deck, shown, saved } = await open(server);
        const release = server.hold();

        const moved = edit().moveTo("entry-Opt", "Side", 1);
        expect(shown()).toEqual(["3 Opt Main", "1 Opt Side"]);
        release();
        expect(await moved).toBe("moved");
        await saved();

        expect(server.calls.filter((call) => call !== "read")).toEqual(["move 1 entry-Opt Side"]);
        expect(deck().cards.map((slot) => slot.tags)).toEqual([["draw"], ["draw"]]);
        await own().undo();
        await vi.waitFor(() => expect(shown()).toEqual(["4 Opt Main"]));
    });

    it("takes some copies back when the server refuses the move", async () => {
        const server = new Server("Owner", "modern");
        server.cards = [entry("Opt", { quantity: 4 }), entry("Opt", { uuid: "side", zone: "Side", quantity: 2 })];
        server.refuse = "move 1 entry-Opt Side";
        const { edit, shown, saved } = await open(server);
        const moved = edit().moveTo("entry-Opt", "Side", 1);
        expect(shown()).toEqual(["3 Opt Main", "3 Opt Side"]);
        expect(await moved).toBe("failed");
        await saved();
        expect(shown()).toEqual(["4 Opt Main", "2 Opt Side"]);
    });

    it("fills in several cards at once, as one Deck change", async () => {
        const server = new Server("Owner", "commander");
        server.cards = [entry("Mountain", { quantity: 3 })];
        const { edit, own, shown, saved } = await open(server);
        const release = server.hold();
        const copies = (name: string, quantity = 1): NewCopies => ({
            printing: name,
            quantity,
            zone: "Main",
            foil: false,
            card: { name } as NewCopies["card"],
        });
        const filled = edit().fill([copies("Opt"), copies("Mountain", 2)]);
        expect(shown()).toEqual(["5 Mountain Main", "1 Opt Main"]);
        release();
        expect(await filled).toBe(true);
        await saved();
        expect(server.calls.filter((call) => call !== "read")).toEqual(["import"]);
        await own().undo();
        await vi.waitFor(() => expect(shown()).toEqual(["3 Mountain Main"]));
    });

    it("swaps copies for another card", async () => {
        const server = new Server("Owner", "modern");
        server.cards = [entry("Opt", { quantity: 4 })];
        const { edit, shown, saved } = await open(server);
        const swapped = edit().swap("entry-Opt", { printing: printing("Consider"), quantity: 1 });
        expect(shown()).toEqual(["3 Opt Main", "1 Consider Main"]);
        expect(await swapped).toBe(true);
        await saved();
        expect(shown()).toEqual(["3 Opt Main", "1 Consider Main"]);
    });

    it("puts tags on and takes them off", async () => {
        const server = new Server("Editor", "modern");
        server.cards = [entry("Opt")];
        const { edit, deck, saved } = await open(server);
        await edit().createTags([{ name: "ramp", color: "lime", icon: "bolt", global: false }]);
        await saved();
        await edit().toggleTag("entry-Opt", "ramp", true);
        expect(deck().cards[0]?.tags).toEqual(["ramp"]);
        await edit().deleteTag("ramp");
        expect(deck().tags).toEqual([]);
        expect(deck().cards[0]?.tags).toEqual([]);
    });
});

describe("tagging a card", () => {
    const tags = [
        { uuid: "theirs", deck: null },
        { uuid: "local", deck: "d1" },
    ] as unknown as Array<DeckTagResponse>;

    it("adds a tag beside the card's others, for everybody at once", async () => {
        const server = new Server("Owner", "modern");
        server.tags = tags;
        server.cards = [entry("Opt", { tags: ["local"] })];
        const { store, edit, deck, saved } = await open(server);
        const other = vi.fn();
        store.subscribe(other);
        void edit().toggleTag("entry-Opt", "theirs", true);
        expect(other).toHaveBeenCalled();
        expect(deck().cards[0]?.tags).toEqual(["local", "theirs"]);
        await saved();
        expect(server.cards[0]?.tags).toEqual(["local", "theirs"]);
    });

    it("lets an Editor assign Deck-only tags, never Global ones", async () => {
        const server = new Server("Editor", "modern");
        server.tags = tags;
        server.cards = [entry("Opt")];
        const { edit, deck, saved } = await open(server);
        const refused = edit().toggleTag("entry-Opt", "theirs", true);
        expect(deck().cards[0]?.tags).toEqual([]);
        expect(await refused).toBe(false);
        expect(await edit().toggleTag("entry-Opt", "local", true)).toBe(true);
        await saved();
        expect(server.cards[0]?.tags).toEqual(["local"]);
    });
});

describe("replacing a tag", () => {
    const tags = [
        { uuid: "theirs", deck: null },
        { uuid: "local", deck: "d1" },
        { uuid: "other", deck: "d1" },
    ] as unknown as Array<DeckTagResponse>;

    /**
     * Opens a deck with one card that has two tags
     *
     * @param role the reader's role
     *
     * @returns the deck
     */
    async function tagged(role: DeckRole = "Owner") {
        const server = new Server(role, "modern");
        server.tags = tags;
        server.cards = [entry("Opt", { tags: ["theirs", "local"] })];
        return { server, ...(await open(server)) };
    }

    it("shows at once and leaves the card's other tags", async () => {
        const { server, edit, deck, saved } = await tagged();
        const replaced = edit().replaceTag("entry-Opt", "local", "other");
        expect(deck().cards[0]?.tags).toEqual(["theirs", "other"]);
        expect(await replaced).toBe("replaced");
        await saved();
        expect(server.cards[0]?.tags).toEqual(["theirs", "other"]);
    });

    it("only takes the old tag off a card that has the new one already", async () => {
        const { server, edit, saved } = await tagged();
        expect(await edit().replaceTag("entry-Opt", "local", "theirs")).toBe("replaced");
        await saved();
        expect(server.cards[0]?.tags).toEqual(["theirs"]);
    });

    it("keeps the old tag when the new one is refused", async () => {
        const { server, edit, deck, saved } = await tagged();
        server.refuse = "tag";
        expect(await edit().replaceTag("entry-Opt", "local", "other")).toBe("failed");
        await saved();
        expect(server.cards[0]?.tags).toEqual(["theirs", "local"]);
        expect(deck().cards[0]?.tags).toEqual(["theirs", "local"]);
    });

    it("leaves both on the card when the old one cannot be taken off", async () => {
        const { server, edit, deck, saved } = await tagged();
        server.refuse = "untag";
        expect(await edit().replaceTag("entry-Opt", "local", "other")).toBe("added");
        await saved();
        expect(server.cards[0]?.tags).toEqual(["theirs", "local", "other"]);
        expect(deck().cards[0]?.tags).toEqual(["theirs", "local", "other"]);
    });

    it("lets an Editor neither take a Global tag off nor put one on this way", async () => {
        const { server, edit, deck } = await tagged("Editor");
        expect(await edit().replaceTag("entry-Opt", "theirs", "other")).toBe("failed");
        expect(await edit().replaceTag("entry-Opt", "local", "theirs")).toBe("failed");
        expect(server.calls.filter((call) => call !== "read")).toEqual([]);
        expect(deck().cards[0]?.tags).toEqual(["theirs", "local"]);
    });
});

describe("the Deck history", () => {
    it("undoes a change that was not written yet when the key was pressed", async () => {
        const server = new Server("Owner", "modern");
        server.cards = [entry("Opt")];
        const { edit, own, deck, shown, saved } = await open(server);
        void edit().setQuantity("entry-Opt", 3);
        await own().undo();
        await saved();
        await vi.waitFor(() => expect(shown()).toEqual(["1 Opt Main"]));
        expect(deck().canUndo).toBe(false);
        expect(deck().canRedo).toBe(true);
    });

    it("leaves the server alone when there is nothing to undo or redo", async () => {
        const server = new Server("Owner", "modern");
        const { own } = await open(server);
        await own().undo();
        await own().redo();
        expect(server.calls.filter((call) => call !== "read")).toEqual([]);
    });

    it("resets the deck to a point", async () => {
        const server = new Server("Owner", "modern");
        server.cards = [entry("Opt")];
        const { own, shown } = await open(server);
        await own().resetTo("change-1");
        await vi.waitFor(() => expect(shown()).toEqual([]));
    });
});

describe("work that writes by itself", () => {
    it("waits its turn, then the deck is read back", async () => {
        const server = new Server("Owner", "modern");
        const { edit, shown } = await open(server);
        const answer = await edit().write(async () => {
            server.cards = [entry("Opt")];
        });
        expect(answer).toBe(true);
        await vi.waitFor(() => expect(shown()).toEqual(["1 Opt Main"]));
        expect(await edit().write(() => Promise.reject(new Error("no")))).toBe(false);
    });
});

describe("what other decks share with a deck", () => {
    const about = ["content", "deviation", "values", "sourcing", "history"];

    /**
     * Opens a deck beside another one that was read, but shows in no Tab right now
     *
     * @param role the reader's role
     *
     * @returns the deck, and what about the other one has to be read again
     */
    async function besideAnother(role: DeckRole = "Owner") {
        const server = new Server(role, "commander");
        server.cards = [entry("Sol Ring")];
        server.tags = [
            { uuid: "ramp", name: "Ramp", color: "lime", icon: "ramp", deck: null },
            { uuid: "local", name: "Local", color: "lime", icon: "ramp", deck: "d1" },
        ] as unknown as Array<DeckTagResponse>;
        const opened = await open(server);
        for (const part of about) opened.client.setQueryData(["workspace", "deck", "member:d2", part], {});
        const outdated = () =>
            about.filter(
                (part) => opened.client.getQueryState(["workspace", "deck", "member:d2", part])?.isInvalidated,
            );
        return { ...opened, server, outdated };
    }

    it.each([
        ["put on a card", (edit: NonNullable<OpenDeck["edit"]>) => edit.toggleTag("entry-Sol Ring", "ramp", true)],
        [
            "renamed",
            (edit: NonNullable<OpenDeck["edit"]>) =>
                edit.updateTag("ramp", { name: "Mana", color: "lime", icon: "ramp", global: true }),
        ],
        ["deleted", (edit: NonNullable<OpenDeck["edit"]>) => edit.deleteTag("ramp")],
    ])("is read again after a card-wide tag was %s", async (_, change) => {
        const { edit, outdated } = await besideAnother();
        expect(await change(edit())).toBe(true);
        await vi.waitFor(() => expect(outdated()).toEqual(["content"]));
    });

    it("stays as it is after a tag of this deck alone or an edit", async () => {
        const { edit, saved, outdated } = await besideAnother();
        await edit().toggleTag("entry-Sol Ring", "local", true);
        await edit().setQuantity("entry-Sol Ring", 2);
        await saved();
        await new Promise((done) => setTimeout(done, 20));
        expect(outdated()).toEqual([]);
    });

    it("learns where its cards could come from once cards were filed here", async () => {
        const { edit, outdated } = await besideAnother();
        await edit().write(async () => undefined);
        await vi.waitFor(() => expect(outdated()).toEqual(["deviation", "values", "sourcing"]));
    });
});

describe("a deck no Tab shows right now", () => {
    it("is read again once a Tab shows it, not before", async () => {
        const server = new Server("Owner", "commander");
        server.cards = [entry("Sol Ring")];
        const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } });
        const { store, shown } = await open(server, client);
        const show = store.hide();
        server.cards = [entry("Opt")];
        const reads = server.calls.length;
        await client.invalidateQueries({ queryKey: ["workspace", "deck"] });
        expect(server.calls).toHaveLength(reads);

        show();
        await vi.waitFor(() => expect(shown()).toEqual(["1 Opt Main"]));
        store.hide()();
        expect(server.calls).toHaveLength(reads + 1);
    });
});

describe("what the collections share with a deck", () => {
    it("is read again after a card-wide tag or a write of its own, not after an edit", async () => {
        const server = new Server("Owner", "commander");
        server.cards = [entry("Sol Ring")];
        const { client, edit, saved } = await open(server);
        const outdated = (...key: Array<string>) => client.getQueryState(["workspace", ...key])?.isInvalidated;
        const forget = () => {
            client.setQueryData(["workspace", "collection", "c1", "cards"], {});
            client.setQueryData(["workspace", "tags"], []);
        };

        forget();
        await edit().setQuantity("entry-Sol Ring", 2);
        await saved();
        expect(outdated("collection", "c1", "cards")).toBe(false);

        await edit().toggleTag("entry-Sol Ring", "ramp", true);
        await vi.waitFor(() => expect(outdated("collection", "c1", "cards")).toBe(true));
        expect(outdated("tags")).toBe(true);

        forget();
        await edit().write(async () => undefined);
        await vi.waitFor(() => expect(outdated("collection", "c1", "cards")).toBe(true));
    });
});
