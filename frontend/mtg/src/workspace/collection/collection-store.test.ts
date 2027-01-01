import { QueryClient, QueryObserver } from "@tanstack/react-query";
import { afterEach, describe, expect, it, vi } from "vitest";
import type {
    ListCardsResponse,
    ListedEntryResponse,
    NewCollectionEntry,
    UpdateCollectionEntryRequest,
} from "src/api/generated";
import type { CardsQuery, CollectionSource } from "src/workspace/collection/collection-source";
import { UNTAGGED } from "src/utils/deck-stats";
import { hasChosenTag } from "src/workspace/tag-filter";
import { CollectionStore } from "src/workspace/collection/collection-store";

const stack = (name: string, extra: Partial<ListedEntryResponse> = {}): ListedEntryResponse => ({
    uuid: `entry-${name}`,
    printing: name,
    quantity: 1,
    condition: "NearMint",
    finish: "Nonfoil",
    signed: false,
    created_at: "2026-01-01T00:00:00Z",
    purchase_price_cents: null,
    acquired_at: null,
    tags: [],
    card: { name } as ListedEntryResponse["card"],
    ...extra,
});

/** The server with one collection: it pages, and can hold back or refuse its answers */
class Server implements CollectionSource {
    calls: Array<string> = [];
    reads: Array<CardsQuery> = [];
    refuse: string | null = null;
    private gate: Promise<void> = Promise.resolve();
    private count = 0;

    /**
     * Starts with some stacks
     *
     * @param stacks what lies in the collection
     */
    constructor(public stacks: Array<ListedEntryResponse>) {}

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

    /** @returns the requests that changed something */
    writes(): Array<string> {
        return this.calls.filter((call) => call !== "cards");
    }

    cards = async (query: CardsQuery): Promise<ListCardsResponse> => {
        this.reads.push(query);
        const limit = query.limit ?? 50;
        const offset = query.offset ?? 0;
        let answer: ListCardsResponse | null = null;
        await this.call("cards", () => {
            const found = this.stacks.filter(
                (one) =>
                    (query.printing == null || one.printing === query.printing) &&
                    (query.condition == null || one.condition === query.condition) &&
                    (query.finish == null || one.finish === query.finish) &&
                    hasChosenTag(one.tags, query.tags ?? []),
            );
            answer = structuredClone({
                entries: found.slice(offset, offset + limit),
                groups: [],
                limit,
                offset,
                listed: found.length,
                total: found.length,
                total_copies: found.reduce((sum, one) => sum + one.quantity, 0),
                next_cursor: null,
            });
        });
        return answer!;
    };

    update = (uuid: string, patch: UpdateCollectionEntryRequest) =>
        this.call(`update ${uuid} ${JSON.stringify(patch)}`, () => {
            this.stacks = this.stacks.map((one) =>
                one.uuid === uuid ? ({ ...one, ...patch } as ListedEntryResponse) : one,
            );
        });

    add = (entry: NewCollectionEntry) =>
        this.call(`add ${entry.quantity} ${entry.printing}`, () => {
            this.stacks = [
                ...this.stacks,
                { ...stack(entry.printing), ...entry, signed: entry.signed ?? false, uuid: `new-${++this.count}` },
            ];
        });

    remove = (uuid: string) =>
        this.call(`remove ${uuid}`, () => (this.stacks = this.stacks.filter((one) => one.uuid !== uuid)));

    assignTag = (uuid: string, tag: string, on: boolean) =>
        this.call(`${on ? "tag" : "untag"} ${uuid} ${tag}`, () => {
            const name = this.stacks.find((one) => one.uuid === uuid)?.card?.name;
            this.stacks = this.stacks.map((one) =>
                one.card?.name === name
                    ? { ...one, tags: [...one.tags.filter((other) => other !== tag), ...(on ? [tag] : [])] }
                    : one,
            );
        });
}

const closers: Array<() => void> = [];

afterEach(() => {
    for (const close of closers.splice(0)) close();
});

/**
 * Opens the server's collection
 *
 * @param server the server
 * @param client what caches the readings
 * @param uuid the collection
 *
 * @returns the store and what a Tab with a query shows
 */
function open(
    server: Server,
    client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } }),
    uuid = "c1",
) {
    const store = new CollectionStore({ uuid, source: server, client, pause: 5 });
    const tab = async (query: CardsQuery = {}) => {
        const observer = new QueryObserver(client, store.pageQuery(query));
        closers.push(observer.subscribe(() => undefined));
        const page = () => {
            const { data } = observer.getCurrentResult();
            return data == null ? null : store.shown(data, query);
        };
        await vi.waitFor(() => expect(page()).not.toBeNull());
        return {
            page: () => page()!,
            shown: () => page()!.entries.map((one) => `${one.quantity} ${one.card?.name ?? one.printing}`),
        };
    };
    const saved = () => vi.waitFor(() => expect(store.isSaving()).toBe(false));
    return { store, client, tab, saved };
}

describe("editing a stack", () => {
    it("shows at once in every Tab and is written after a pause, as one request", async () => {
        const server = new Server([stack("Sol Ring"), stack("Opt")]);
        const { store, tab, saved } = open(server);
        const all = await tab();
        const one = await tab({ printing: "Sol Ring" });

        void store.edit("entry-Sol Ring", { quantity: 2 });
        void store.edit("entry-Sol Ring", { quantity: 3, finish: "Foil" });

        expect(all.shown()).toEqual(["3 Sol Ring", "1 Opt"]);
        expect(one.shown()).toEqual(["3 Sol Ring"]);
        expect(all.page().total_copies).toBe(4);
        expect(server.writes()).toEqual([]);

        await saved();
        expect(server.writes()).toEqual(['update entry-Sol Ring {"quantity":3,"finish":"Foil"}']);
        expect(all.shown()).toEqual(["3 Sol Ring", "1 Opt"]);
        await vi.waitFor(() => expect(all.page().total_copies).toBe(4));
    });

    it("takes the edit back when the server refuses it, and keeps the ones after it", async () => {
        const server = new Server([stack("Sol Ring"), stack("Opt")]);
        const { store, tab, saved } = open(server);
        const all = await tab();
        server.refuse = 'update entry-Sol Ring {"quantity":4}';

        const refused = store.edit("entry-Sol Ring", { quantity: 4 });
        const written = store.edit("entry-Opt", { quantity: 2 });
        expect(all.shown()).toEqual(["4 Sol Ring", "2 Opt"]);

        expect(await refused).toBe(false);
        expect(await written).toBe(true);
        await saved();
        expect(all.shown()).toEqual(["1 Sol Ring", "2 Opt"]);
    });

    it("keeps an edit made while the one before it is on its way", async () => {
        const server = new Server([stack("Sol Ring")]);
        const { store, tab, saved } = open(server);
        const all = await tab();
        const release = server.hold();
        void store.edit("entry-Sol Ring", { quantity: 2 });
        await vi.waitFor(() => expect(server.writes()).toHaveLength(1));

        void store.edit("entry-Sol Ring", { quantity: 3 });
        release();
        await vi.waitFor(() => expect(server.writes()).toHaveLength(2));

        expect(all.shown()).toEqual(["3 Sol Ring"]);
        await saved();
        expect(all.shown()).toEqual(["3 Sol Ring"]);
        expect(server.stacks[0].quantity).toBe(3);
    });

    it("writes what waits at once when it has to", async () => {
        const server = new Server([stack("Sol Ring")]);
        const { store, tab } = open(server);
        await tab();
        void store.edit("entry-Sol Ring", { quantity: 2 });

        await store.flush();

        expect(server.stacks[0].quantity).toBe(2);
        expect(store.isSaving()).toBe(false);
    });

    it("shows another printing at once and finds the stack under it", async () => {
        const server = new Server([stack("sol-1", { card: { name: "Sol Ring" } as ListedEntryResponse["card"] })]);
        const { store, tab, saved } = open(server);
        const all = await tab();
        expect(store.printingOf("entry-sol-1", "sol-1")).toBe("sol-1");

        void store.edit("entry-sol-1", { printing: "sol-2" });

        expect(all.page().entries[0].printing).toBe("sol-2");
        expect(store.printingOf("entry-sol-1", "sol-1")).toBe("sol-2");
        expect(store.find("entry-sol-1")?.printing).toBe("sol-2");
        await saved();
        expect(store.printingOf("entry-sol-1", "sol-1")).toBe("sol-2");
        expect(store.find("entry-gone")).toBeNull();
    });
});

describe("removing a stack", () => {
    it("takes it off every page at once, after the edits before it", async () => {
        const server = new Server([stack("Sol Ring", { quantity: 3 }), stack("Opt")]);
        const { store, tab } = open(server);
        const all = await tab();
        void store.edit("entry-Opt", { quantity: 5 });

        const removed = store.remove("entry-Sol Ring");

        expect(all.shown()).toEqual(["5 Opt"]);
        expect(all.page()).toMatchObject({ total: 1, listed: 1, total_copies: 5 });
        expect(await removed).toBe(true);
        expect(server.writes()).toEqual(['update entry-Opt {"quantity":5}', "remove entry-Sol Ring"]);
    });
});

describe("filing a copy", () => {
    const copy = { quantity: 1, condition: "NearMint", finish: "Nonfoil", signed: false } as const;

    it("joins the stack of the same shape and folds the price", async () => {
        const server = new Server([
            stack("Opt", { uuid: "signed", signed: true }),
            stack("Opt", { uuid: "plain", quantity: 3, purchase_price_cents: 100 }),
        ]);
        const { store, tab } = open(server);
        await tab();

        expect(await store.file({ ...copy, printing: "Opt", purchase_price_cents: 200 })).toBe(true);

        expect(server.writes()).toEqual(['update plain {"quantity":4,"purchase_price_cents":125}']);
    });

    it("becomes a stack of its own where there is none, and a second one joins it", async () => {
        const server = new Server([stack("Sol Ring")]);
        const { store, tab } = open(server);
        const all = await tab();
        const counting = await tab({ printing: "Opt", limit: 1 });
        const one = { ...copy, printing: "Opt", purchase_price_cents: null };

        const both = Promise.all([store.file(one), store.file(one)]);

        expect(counting.page().total_copies).toBe(2);
        expect(await both).toEqual([true, true]);
        expect(server.writes()).toEqual(["add 1 Opt", 'update new-1 {"quantity":2,"purchase_price_cents":null}']);
        await vi.waitFor(() => expect(all.shown()).toEqual(["1 Sol Ring", "2 Opt"]));
        expect(counting.page().total_copies).toBe(2);
    });
});

describe("taking a copy out", () => {
    it("takes it from the stack a copy is filed into, then from the others", async () => {
        const server = new Server([
            stack("Opt", { uuid: "plain" }),
            stack("Opt", { uuid: "foil", finish: "Foil", quantity: 2 }),
        ]);
        const { store, tab } = open(server);
        const counting = await tab({ printing: "Opt" });

        const both = Promise.all([store.take("Opt", "Nonfoil"), store.take("Opt", "Nonfoil")]);

        expect(counting.page().total_copies).toBe(1);
        await both;
        expect(server.writes()).toEqual(["remove plain", 'update foil {"quantity":1}']);
        expect(await store.take("Sol Ring", "Nonfoil")).toBe(false);
    });
});

describe("tagging a card", () => {
    it("shows on every stack of the card at once", async () => {
        const card = { name: "Opt" } as ListedEntryResponse["card"];
        const server = new Server([stack("opt-1", { card }), stack("opt-2", { card }), stack("Sol Ring")]);
        const { store, tab, saved } = open(server);
        const all = await tab();
        const tags = () => all.page().entries.map((one) => one.tags);

        void store.toggleTag("entry-opt-1", "cantrip", true);
        expect(tags()).toEqual([["cantrip"], ["cantrip"], []]);
        await saved();
        expect(server.writes()).toEqual(["tag entry-opt-1 cantrip"]);

        void store.toggleTag("entry-opt-2", "cantrip", false);
        expect(tags()).toEqual([[], [], []]);
        await saved();
        expect(tags()).toEqual([[], [], []]);
    });
});

describe("adding a tag to a card that has one", () => {
    it("keeps the other one, and tells every Tab before the server has answered", async () => {
        const server = new Server([stack("Opt", { tags: ["cantrip"] })]);
        const { store, tab, saved } = open(server);
        const [one, other] = [await tab(), await tab({ search: "Opt" })];
        void store.toggleTag("entry-Opt", "blue", true);
        for (const shown of [one, other]) expect(shown.page().entries[0]?.tags).toEqual(["cantrip", "blue"]);
        expect(server.writes()).toEqual([]);
        await saved();
        expect(server.writes()).toEqual(["tag entry-Opt blue"]);
        for (const shown of [one, other]) expect(shown.page().entries[0]?.tags).toEqual(["cantrip", "blue"]);
    });
});

describe("tagging a card while the cards are narrowed to tags", () => {
    const tagged = (name: string, tags: Array<string>) => stack(name, { tags, quantity: 2 });

    it("takes it out of the pages it no longer belongs to at once, and brings it into the others", async () => {
        const server = new Server([tagged("Opt", ["cantrip"]), tagged("Sol Ring", ["ramp"]), tagged("Elf", [])]);
        const { store, tab, saved } = open(server);
        const cantrips = await tab({ tags: ["cantrip"] });
        const either = await tab({ tags: ["cantrip", UNTAGGED] });
        const untagged = await tab({ tags: [UNTAGGED] });

        void store.toggleTag("entry-Opt", "cantrip", false);
        expect(cantrips.shown()).toEqual([]);
        expect(cantrips.page()).toMatchObject({ total: 0, total_copies: 0 });
        expect(either.shown()).toEqual(["2 Opt", "2 Elf"]);
        await saved();
        await vi.waitFor(() => expect(untagged.shown()).toEqual(["2 Opt", "2 Elf"]));

        void store.toggleTag("entry-Elf", "ramp", true);
        expect(untagged.shown()).toEqual(["2 Opt"]);
        expect(either.page()).toMatchObject({ total: 1, total_copies: 2 });
        await saved();
    });

    it("brings it back when the server refuses", async () => {
        const server = new Server([tagged("Opt", ["cantrip"])]);
        const { store, tab } = open(server);
        const cantrips = await tab({ tags: ["cantrip"] });
        server.refuse = "untag entry-Opt cantrip";

        expect(await store.toggleTag("entry-Opt", "cantrip", false)).toBe(false);

        expect(cantrips.shown()).toEqual(["2 Opt"]);
    });
});

describe("replacing a tag in a collection", () => {
    const names = (shown: { page: () => ListCardsResponse }) => shown.page().entries.map((one) => one.card?.name);

    /**
     * Opens a collection as the columns of two tags show it
     *
     * @returns the collection and its columns
     */
    async function columns() {
        const server = new Server([
            stack("Brainstorm", { tags: ["draw"] }),
            stack("Opt", { tags: ["cheap", "blue"], quantity: 3 }),
            stack("Ponder", { tags: ["draw"] }),
        ]);
        const opened = open(server);
        const cheap = await opened.tab({ sort: "name", tags: ["cheap"] });
        const draw = await opened.tab({ sort: "name", tags: ["draw"] });
        return { server, cheap, draw, ...opened };
    }

    it("moves the card from one column to the other at once, and leaves its other tags", async () => {
        const { server, store, cheap, draw, saved } = await columns();
        const replaced = store.replaceTag("entry-Opt", "cheap", "draw");
        expect(names(cheap)).toEqual([]);
        expect(names(draw)).toEqual(["Brainstorm", "Opt", "Ponder"]);
        expect(draw.page()).toMatchObject({ total: 3, listed: 3, total_copies: 5 });
        expect(await replaced).toBe("replaced");
        await saved();
        expect(server.writes()).toEqual(["tag entry-Opt draw", "untag entry-Opt cheap"]);
        expect(server.stacks.find((one) => one.printing === "Opt")?.tags).toEqual(["blue", "draw"]);
        expect(names(draw)).toEqual(["Brainstorm", "Opt", "Ponder"]);
    });

    it("keeps the old tag when the new one is refused", async () => {
        const { server, store, cheap, draw, saved } = await columns();
        server.refuse = "tag entry-Opt draw";
        expect(await store.replaceTag("entry-Opt", "cheap", "draw")).toBe("failed");
        await saved();
        expect(server.writes()).toEqual(["tag entry-Opt draw"]);
        expect(names(cheap)).toEqual(["Opt"]);
        expect(names(draw)).toEqual(["Brainstorm", "Ponder"]);
    });

    it("leaves both on the card when the old one cannot be taken off", async () => {
        const { server, store, cheap, draw, saved } = await columns();
        server.refuse = "untag entry-Opt cheap";
        expect(await store.replaceTag("entry-Opt", "cheap", "draw")).toBe("added");
        await saved();
        await vi.waitFor(() => expect(names(draw)).toEqual(["Brainstorm", "Opt", "Ponder"]));
        expect(names(cheap)).toEqual(["Opt"]);
    });

    it("moves it on at once while the last move is still on its way", async () => {
        const server = new Server([stack("Opt", { tags: ["cheap"] }), stack("Ponder", { tags: ["draw"] })]);
        const { store, tab, saved } = open(server);
        const [cheap, draw, blue] = await Promise.all(
            ["cheap", "draw", "blue"].map((tag) => tab({ sort: "name", tags: [tag] })),
        );
        const release = server.hold();
        void store.replaceTag("entry-Opt", "cheap", "draw");
        expect(names(draw!)).toEqual(["Opt", "Ponder"]);
        void store.replaceTag("entry-Opt", "draw", "blue");
        expect([cheap, draw, blue].map((column) => names(column!))).toEqual([[], ["Ponder"], ["Opt"]]);
        release();
        await saved();
        expect(server.stacks[0].tags).toEqual(["blue"]);
    });
});

describe("what is read again after a tag was changed", () => {
    /**
     * Opens columns for several tags beside all cards, and forgets that they were read
     *
     * @returns the collection, and which pages were read since by their tags
     */
    async function beside() {
        const tags = ["cheap", "blue"];
        const server = new Server([stack("Opt", { tags }), stack("Ponder", { tags: ["draw"] }), stack("Elf")]);
        const opened = open(server);
        await opened.tab();
        const columns = ["cheap", "draw", "blue", UNTAGGED];
        const [, , blue] = await Promise.all(columns.map((tag) => opened.tab({ sort: "name", tags: [tag] })));
        server.reads.splice(0);
        const reads = () => server.reads.map(({ tags: asked }) => asked?.join() ?? "all").sort();
        return { server, blue: blue!, reads, ...opened };
    }

    it("is every page whose cards may have changed, each once", async () => {
        const { store, blue, reads, saved } = await beside();
        expect(await store.replaceTag("entry-Opt", "cheap", "draw")).toBe("replaced");
        await saved();
        await new Promise((done) => setTimeout(done, 20));
        expect(reads()).toEqual(["all", "cheap", "draw", UNTAGGED]);
        expect(blue.page().entries[0]?.tags).toEqual(["blue", "draw"]);
    });

    it("is every page when a write failed or something else changed as well", async () => {
        const { server, store, blue, reads, saved } = await beside();
        server.refuse = "untag entry-Opt cheap";
        await store.replaceTag("entry-Opt", "cheap", "draw");
        await saved();
        await vi.waitFor(() => expect(blue.page().entries[0]?.tags).toEqual(["cheap", "blue", "draw"]));
        server.reads.splice(0);

        void store.edit("entry-Opt", { quantity: 2 });
        await store.toggleTag("entry-Elf", "draw", true);
        await saved();
        await vi.waitFor(() => expect(reads()).toEqual(["all", "blue", "cheap", "draw", UNTAGGED]));
    });

    it("is a page that was still on its way", async () => {
        const { server, store, client, saved } = await beside();
        const read = server.hold();
        const late = new QueryObserver(client, store.pageQuery({ sort: "name", tags: ["blue"], limit: 9 }));
        closers.push(late.subscribe(() => undefined));
        server.hold()();
        await store.toggleTag("entry-Ponder", "cheap", true);
        await saved();
        await vi.waitFor(() => expect(late.getCurrentResult().data?.total).toBe(1));
        read();
    });
});

describe("a card that gets a tag", () => {
    it("shows at once on the page it belongs on, never on one it might not", async () => {
        const many = ["Brainstorm", "Consider", "Ponder", "Preordain"].map((name) => stack(name, { tags: ["draw"] }));
        const server = new Server([...many, stack("Opt"), stack("Zap"), stack("Ancestral")]);
        const { store, tab, saved } = open(server);
        await tab();
        const names = (shown: { page: () => ListCardsResponse }) => shown.page().entries.map((one) => one.card?.name);
        const first = await tab({ sort: "name", tags: ["draw"], limit: 3, offset: 0 });
        const last = await tab({ sort: "name", tags: ["draw"], limit: 3, offset: 3 });
        const found = await tab({ sort: "name", tags: ["draw"], search: "pre" });

        const release = server.hold();
        void store.toggleTag("entry-Opt", "draw", true);
        expect(names(first)).toEqual(["Brainstorm", "Consider", "Opt"]);
        void store.toggleTag("entry-Ancestral", "draw", true);
        expect(names(last)).toEqual(["Preordain"]);
        void store.toggleTag("entry-Zap", "draw", true);
        expect(names(first)).toEqual(["Ancestral", "Brainstorm", "Consider"]);
        expect(names(last)).toEqual(["Preordain", "Zap"]);
        expect(names(found)).not.toContain("Opt");
        release();
        await saved();
    });

    it("leaves a page alone on which it belonged before", async () => {
        const first = stack("Forest", { uuid: "f1", tags: ["cheap", "land"] });
        const second = stack("Forest", { uuid: "f2", tags: ["cheap", "land"] });
        const others = [stack("Opt", { tags: ["land"] }), stack("Elf", { tags: ["land"] })];
        const server = new Server([others[1]!, first, second, others[0]!]);
        const { store, tab, saved } = open(server);
        await tab({ sort: "name", tags: ["cheap"] });
        const last = await tab({ sort: "name", tags: ["land"], limit: 2, offset: 2 });
        const shown = () => [last.page().listed, ...last.page().entries.map((one) => one.uuid)];
        expect(shown()).toEqual([4, "f2", "entry-Opt"]);

        void store.replaceTag("f1", "cheap", "draw");
        expect(shown()).toEqual([4, "f2", "entry-Opt"]);
        expect(last.page().entries[0]?.tags).toEqual(["land", "draw"]);
        await saved();
        expect(shown()).toEqual([4, "f2", "entry-Opt"]);
    });
});

describe("the counts of single printings", () => {
    it("are only read again where their printing was touched", async () => {
        const server = new Server([stack("Opt"), stack("Sol Ring"), stack("Island")]);
        const { store, tab } = open(server);
        await tab({ printing: "Sol Ring" });
        const opt = await tab({ printing: "Opt" });
        const read = () => server.reads.splice(0);
        read();

        await store.file({ printing: "Opt", quantity: 1, condition: "NearMint", finish: "Nonfoil", signed: false });
        await vi.waitFor(() => expect(opt.shown()).toEqual(["2 Opt"]));
        expect(read().filter((query) => query.limit === undefined)).toEqual([{ printing: "Opt" }]);

        await store.edit("entry-Opt", { printing: "Sol Ring" });
        await vi.waitFor(() => expect(server.reads).toHaveLength(2));
        expect(read()).toEqual(expect.arrayContaining([{ printing: "Opt" }, { printing: "Sol Ring" }]));

        await store.write(async () => undefined);
        await vi.waitFor(() => expect(server.reads).toHaveLength(2));
    });
});

describe("a write of its own, e.g. of a dialog", () => {
    it("comes after the edits that wait, then the pages are read again", async () => {
        const server = new Server([stack("Sol Ring")]);
        const { store, tab } = open(server);
        const all = await tab();
        void store.edit("entry-Sol Ring", { quantity: 2 });

        await store.write(async () => {
            expect(server.stacks[0].quantity).toBe(2);
            server.stacks = [...server.stacks, stack("Opt")];
        });

        await vi.waitFor(() => expect(all.shown()).toEqual(["2 Sol Ring", "1 Opt"]));
    });
});

describe("moving copies into another collection", () => {
    const pair = async () => {
        const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } });
        const from = new Server([
            stack("Opt", { quantity: 3, finish: "Foil", condition: "Played", purchase_price_cents: 50 }),
        ]);
        const to = new Server([]);
        const source = open(from, client, "c1");
        const target = open(to, client, "c2");
        const right = await target.tab();
        const counting = await target.tab({ printing: "Opt" });
        return { from, to, source, target, left: await source.tab(), right, counting };
    };

    it("carries over what is known about them", async () => {
        const { from, to, source, target, left, right, counting } = await pair();

        const moved = source.store.moveTo(target.store, left.page().entries[0], 1);

        expect(left.shown()).toEqual(["2 Opt"]);
        expect(counting.page().total_copies).toBe(1);
        expect(await moved).toBe("moved");
        expect(from.stacks[0].quantity).toBe(2);
        expect(to.stacks[0]).toMatchObject({
            quantity: 1,
            finish: "Foil",
            condition: "Played",
            purchase_price_cents: 50,
        });
        await vi.waitFor(() => expect(right.shown()).toEqual(["1 Opt"]));
    });

    it("removes the stack with its last copy", async () => {
        const { from, to, source, target, left } = await pair();
        await source.store.moveTo(target.store, left.page().entries[0], 3);
        expect(from.stacks).toEqual([]);
        expect(to.stacks[0].quantity).toBe(3);
    });

    it("leaves everything as it was when either side refuses", async () => {
        const { from, to, source, target, left } = await pair();
        const [entry] = left.page().entries;

        to.refuse = "add 1 Opt";
        expect(await source.store.moveTo(target.store, entry, 1)).toBe("refused");
        expect([from.stacks[0].quantity, to.stacks.length]).toEqual([3, 0]);

        from.refuse = 'update entry-Opt {"quantity":2}';
        expect(await source.store.moveTo(target.store, entry, 1)).toBe("refused");
        expect([from.stacks[0].quantity, to.stacks.length]).toEqual([3, 0]);
        await vi.waitFor(() => expect(left.shown()).toEqual(["3 Opt"]));
    });
});

describe("a move between collections that breaks off halfway", () => {
    const broken = async () => {
        const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } });
        const from = new Server([stack("Opt", { quantity: 3 })]);
        const to = new Server([]);
        const source = open(from, client, "c1");
        const target = open(to, client, "c2");
        const [entry] = (await source.tab()).page().entries;
        return { from, to, source, target, entry };
    };

    it("counts as moved when the copies left although the answer got lost", async () => {
        const { from, to, source, target, entry } = await broken();
        const { remove } = from;
        from.remove = async (uuid) => {
            await remove(uuid);
            throw new Error("the answer got lost");
        };
        expect(await source.store.moveTo(target.store, entry, 3)).toBe("moved");
        expect([from.stacks.length, to.stacks[0].quantity]).toEqual([0, 3]);
    });

    it("leaves the copies in both while nobody can tell whether they left", async () => {
        const { from, to, source, target, entry } = await broken();
        from.remove = async () => {
            from.cards = () => Promise.reject(new Error("offline"));
            throw new Error("offline");
        };
        expect(await source.store.moveTo(target.store, entry, 3)).toBe("doubled");
        expect([from.stacks[0].quantity, to.stacks[0].quantity]).toEqual([3, 3]);
    });

    it("leaves the copies in both when the way back fails as well", async () => {
        const { from, to, source, target, entry } = await broken();
        from.refuse = "remove entry-Opt";
        to.remove = () => Promise.reject(new Error("offline"));
        expect(await source.store.moveTo(target.store, entry, 3)).toBe("doubled");
        expect([from.stacks[0].quantity, to.stacks[0].quantity]).toEqual([3, 3]);
    });
});

describe("moves between collections in both directions at once", () => {
    it("all come through", async () => {
        const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } });
        const left = new Server([stack("Opt", { quantity: 4 })]);
        const right = new Server([stack("Sol Ring")]);
        const one = open(left, client, "c1");
        const other = open(right, client, "c2");
        const [opt] = (await one.tab()).page().entries;
        const [ring] = (await other.tab()).page().entries;
        const release = left.hold();

        const moves = [
            one.store.moveTo(other.store, opt, 1),
            one.store.moveTo(other.store, opt, 1),
            other.store.moveTo(one.store, ring, 1),
        ];
        release();

        expect(await Promise.all(moves)).toEqual(["moved", "moved", "moved"]);
        const held = (server: Server) => server.stacks.map((one) => `${one.quantity} ${one.printing}`).sort();
        expect([held(left), held(right)]).toEqual([["1 Sol Ring", "2 Opt"], ["2 Opt"]]);
    });
});

describe("what else shows a collection", () => {
    it("is read again after a change", async () => {
        vi.useFakeTimers();
        try {
            const server = new Server([stack("Sol Ring")]);
            const { store, client } = open(server);
            client.setQueryData(["workspace", "collections", "own"], []);
            client.setQueryData(["workspace", "collection", "c1", "statistics"], {});
            client.setQueryData(["workspace", "deck", "member:d1", "sourcing"], {});
            client.setQueryData(["workspace", "deck", "member:d1", "content"], {});
            const outdated = (...key: Array<string>) => client.getQueryState(key)?.isInvalidated;

            void store.remove("entry-Sol Ring");
            await vi.advanceTimersByTimeAsync(10);
            expect(outdated("workspace", "collection", "c1", "statistics")).toBe(true);
            expect(outdated("workspace", "deck", "member:d1", "sourcing")).toBe(true);
            expect(outdated("workspace", "deck", "member:d1", "content")).toBe(false);
            expect(outdated("workspace", "collections", "own")).toBe(false);

            await vi.advanceTimersByTimeAsync(1000);
            expect(outdated("workspace", "collections", "own")).toBe(true);
        } finally {
            vi.useRealTimers();
        }
    });
});
