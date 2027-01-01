/**
 * The cards of a collection, shared by every Tab that shows them: a change shows at once on every
 * page of them that is open, is written after the ones before it, and is taken back when the server
 * refuses it. Only pages are ever read, never the whole collection. Knows nothing of React.
 */

import { queryOptions } from "@tanstack/react-query";
import type { Query, QueryClient, QueryKey } from "@tanstack/react-query";
import type { CardFinish, ListCardsResponse, ListedEntryResponse, NewCollectionEntry } from "src/api/generated";
import { UNTAGGED } from "src/utils/deck-stats";
import { foldPriceCents } from "src/utils/prices";
import type { EntryEdit } from "src/utils/use-entry-mutations";
import { cardsQueryOf, COLLECTION_KEY, COLLECTIONS_KEY, collectionKey } from "src/workspace/collection/collection-key";
import {
    dropEntry,
    editEntry,
    keepCopies,
    stackToTakeFrom,
    tagCard,
    twinOf,
} from "src/workspace/collection/collection-page";
import type { TagChange } from "src/workspace/collection/collection-page";
import type { CardsQuery, CollectionSource } from "src/workspace/collection/collection-source";
import { outdateSourcing, outdateTags } from "src/workspace/outdated";
import { replaceTag } from "src/workspace/tag-replacement";
import type { TagReplacement } from "src/workspace/tag-replacement";

/** What a {@link CollectionStore} is made from */
export type CollectionStoreOptions = {
    /** The collection */
    uuid: string;
    /** Where it is read from and written to */
    source: CollectionSource;
    /** Keeps what was read */
    client: QueryClient;
    /** How long editing a stack has to pause before it is written, in ms */
    pause?: number;
};

/** One step from a page to a changed page */
type Step = (page: ListCardsResponse, query: CardsQuery) => ListCardsResponse;

/** A change on top of the pages that were read */
type Change = {
    /** Applies it; applied to a page that already has it, it changes nothing */
    step: Step;
    /** Whether the server has it */
    written: boolean;
};

/** Copies to file: a printing in one shape, and what is known about them */
export type Copies = NewCollectionEntry & {
    /** Whether they are signed */
    signed: boolean;
};

/**
 * What became of copies on their way to another collection: they moved, both collections are as
 * they were, or the copies are in both, since they arrived but could not be taken out or put back
 */
export type Transfer = "moved" | "refused" | "doubled";

/** Whether copies left a stack, where the server's answer may have got lost */
type Departure = "gone" | "held" | "unknown";

/** What the listing says about a card */
type ListedCard = ListedEntryResponse["card"];

/** Which Global tags a write puts on cards or takes off: `none`, exactly these, or `any` where that is not known */
type Retagging = "none" | "any" | Array<string>;

/** An edit that waits for the next one to the same stack */
type Waiting = {
    /** The change it shows as */
    change: Change;
    /** All that changes */
    edit: EntryEdit;
    /** What the listing says about the card, where another printing changes that */
    card: ListedCard | undefined;
    /** The printing the stack held before, none where no page has the stack */
    before: Array<string> | null;
    /** Tells whether it was written */
    done: Array<(written: boolean) => void>;
};

/** How long after a stack changed the lists of collections are read again, in ms */
const LISTS_DELAY = 1000;

/** How many stacks of one printing are looked through, as many as the server hands out at once */
const STACKS_OF_PRINTING = 200;

/**
 * The page that holds every stack of a printing
 *
 * @param printing the printing
 *
 * @returns the query, one that every Tab asking about the printing shares
 */
export function stacksOf(printing: string): CardsQuery {
    return { printing, limit: STACKS_OF_PRINTING };
}

/**
 * Whether a page lists the same cards after some tags were changed, so that it need not be read
 * again: it is narrowed to other tags, and was read to the end before
 *
 * @param query the query of the page
 * @param uuid the collection whose cards changed
 * @param retagged the tags that were changed, `null` where that is not all
 *
 * @returns whether it does, `false` for anything but such a page
 */
function keepsItsCards(query: Query, uuid: string, retagged: Set<string> | null): boolean {
    const { queryKey, state } = query;
    const { tags = [] } = cardsQueryOf(queryKey) ?? {};
    if (state.data === undefined || state.isInvalidated) return false;
    if (retagged === null || tags.length === 0 || queryKey[COLLECTION_KEY.length] !== uuid) return false;
    return !tags.some((tag) => tag === UNTAGGED || retagged.has(tag));
}

/** Holds the cards of one collection and changes them */
export class CollectionStore {
    private readonly options: CollectionStoreOptions;
    private readonly listeners = new Set<() => void>();
    private readonly waiting = new Map<string, Waiting>();
    private readonly printings = new Map<string, string>();
    private changes: Array<Change> = [];
    private queue: Promise<unknown> = Promise.resolve();
    private pending = 0;
    private tagged = false;
    private retagged: Set<string> | null = new Set();
    private touched: Set<string> | null = new Set();
    private pause: ReturnType<typeof setTimeout> | null = null;
    private listsTimer: ReturnType<typeof setTimeout> | null = null;

    /**
     * Opens a collection; nothing is read before somebody asks for a page
     *
     * @param options the collection and what it is read with
     */
    constructor(options: CollectionStoreOptions) {
        this.options = options;
    }

    /**
     * Listens to the changes that are not part of the pages yet
     *
     * @param listener called after a change
     *
     * @returns the way to stop listening
     */
    subscribe = (listener: () => void): (() => void) => {
        this.listeners.add(listener);
        return () => void this.listeners.delete(listener);
    };

    /** @returns the changes that are not part of the pages yet, the same object until that changes */
    getChanges = (): ReadonlyArray<unknown> => this.changes;

    /** @returns whether changes wait or are on their way to the server */
    isSaving(): boolean {
        return this.pending > 0 || this.waiting.size > 0;
    }

    /**
     * How a page of the collection is read and where it is kept
     *
     * @param query which stacks it holds
     *
     * @returns the query, which answers `null` when the collection is gone
     */
    pageQuery(query: CardsQuery) {
        return queryOptions({
            queryKey: collectionKey(this.options.uuid, "cards", query),
            queryFn: () => this.options.source.cards(query),
        });
    }

    /**
     * A page with every change on it, also those that are on their way
     *
     * @param page the page as it was read
     * @param query which stacks it holds
     *
     * @returns the page as it shows
     */
    shown(page: ListCardsResponse, query: CardsQuery): ListCardsResponse {
        return this.changes.reduce((result, change) => change.step(result, query), page);
    }

    /**
     * Finds a stack on the pages that were read, also where only a change that is on its way put it there
     *
     * @param entry the stack
     *
     * @returns the stack as it shows, `null` where no page shows it
     */
    find(entry: string): ListedEntryResponse | null {
        const cards = collectionKey(this.options.uuid, "cards");
        for (const [key, page] of this.options.client.getQueriesData<ListCardsResponse | null>({ queryKey: cards })) {
            if (page == null) continue;
            const found = this.shown(page, cardsQueryOf(key)!).entries.find((one) => one.uuid === entry);
            if (found !== undefined) return found;
        }
        return null;
    }

    /**
     * The printing a stack holds by now, which may have been changed since somebody noted it
     *
     * @param entry the stack
     * @param noted the printing it held then
     *
     * @returns the printing
     */
    printingOf(entry: string, noted: string): string {
        return this.printings.get(entry) ?? noted;
    }

    /**
     * The printing of a stack, for {@link touched}
     *
     * @param entry the stack
     *
     * @returns the printing, `null` where no page has the stack
     */
    private printingsOf(entry: string): Array<string> | null {
        const found = this.find(entry);
        return found === null ? null : [found.printing];
    }

    /**
     * Edits a stack. Edits that follow each other quickly are written as one.
     *
     * @param entry the stack
     * @param edit what changes
     * @param card what the listing says about the card, where another printing changes that
     *
     * @returns whether it was written
     */
    edit(entry: string, edit: EntryEdit, card?: ListedCard): Promise<boolean> {
        const known = this.waiting.get(entry);
        const all = { ...known?.edit, ...edit };
        const shownCard = card ?? known?.card;
        const before = known === undefined ? this.printingsOf(entry) : known.before;
        const change: Change = { step: (page) => editEntry(page, entry, all, shownCard), written: false };
        if (edit.printing != null) this.printings.set(entry, edit.printing);
        return new Promise((done) => {
            this.waiting.set(entry, {
                change,
                edit: all,
                card: shownCard,
                before,
                done: [...(known?.done ?? []), done],
            });
            this.changes = [...this.changes.filter((one) => one !== known?.change), change];
            if (this.pause !== null) clearTimeout(this.pause);
            this.pause = setTimeout(() => this.sendWaiting(), this.options.pause ?? 600);
            this.publish();
        });
    }

    /**
     * Removes a stack
     *
     * @param entry the stack
     *
     * @returns whether it was written
     */
    remove(entry: string): Promise<boolean> {
        return this.enqueue(
            (page) => dropEntry(page, entry),
            this.printingsOf(entry),
            () => this.options.source.remove(entry),
        );
    }

    /**
     * Files copies: into the stack of the same shape, its price folded over all of them, or as a
     * stack of their own where there is none
     *
     * @param copies the copies
     *
     * @returns whether it was written
     */
    file(copies: Copies): Promise<boolean> {
        return this.receive(copies, () => this.put(copies));
    }

    /**
     * Shows copies as filed at once and files them in turn
     *
     * @param copies the copies
     * @param send files them
     *
     * @returns whether it was written
     */
    private receive(copies: Copies, send: () => Promise<unknown>): Promise<boolean> {
        const step: Step = (page, query) => {
            if (query.printing !== copies.printing || query.condition != null || query.finish != null) return page;
            const found = twinOf(page.entries, copies);
            if (found !== undefined) return editEntry(page, found.uuid, { quantity: found.quantity + copies.quantity });
            return { ...page, total_copies: page.total_copies + copies.quantity };
        };
        return this.enqueue(step, [copies.printing], send);
    }

    /**
     * Files copies on the server
     *
     * @param copies the copies
     *
     * @returns takes exactly them back out
     */
    private async put(copies: Copies): Promise<() => Promise<unknown>> {
        const { source } = this.options;
        const twin = async () => {
            const { printing, condition, finish } = copies;
            const page = await source.cards({ printing, condition, finish, limit: STACKS_OF_PRINTING });
            return twinOf(page?.entries ?? [], copies);
        };
        const found = await twin();
        if (found === undefined) {
            await source.add(copies);
            return async () => {
                const filed = await twin();
                if (filed !== undefined) await this.leave(filed.uuid, filed.quantity - copies.quantity);
            };
        }
        const { quantity, purchase_price_cents: price = null } = found;
        await source.update(found.uuid, {
            quantity: quantity + copies.quantity,
            purchase_price_cents: foldPriceCents([
                { priceCents: price, quantity },
                { priceCents: copies.purchase_price_cents, quantity: copies.quantity },
            ]),
        });
        return () => source.update(found.uuid, { quantity, purchase_price_cents: price });
    }

    /**
     * Takes one copy of a printing out, from the stack a new copy would be filed into where there is one
     *
     * @param printing the printing
     * @param finish the finish a new copy would be filed in
     *
     * @returns whether there was one and it is out
     */
    async take(printing: string, finish: CardFinish): Promise<boolean> {
        const { source } = this.options;
        let taken = false;
        const written = await this.enqueue(
            (page, query) => {
                const found = query.printing === printing ? stackToTakeFrom(page.entries, printing, finish) : undefined;
                return found === undefined ? page : keepCopies(page, found.uuid, found.quantity - 1);
            },
            [printing],
            async () => {
                const page = await source.cards(stacksOf(printing));
                const found = stackToTakeFrom(page?.entries ?? [], printing, finish);
                if (found === undefined) return;
                await this.leave(found.uuid, found.quantity - 1);
                taken = true;
            },
        );
        return written && taken;
    }

    /**
     * Writes how many copies stay in a stack
     *
     * @param entry the stack
     * @param quantity how many, none removes the stack
     *
     * @returns resolves once it is written
     */
    private leave(entry: string, quantity: number): Promise<unknown> {
        const { source } = this.options;
        return quantity < 1 ? source.remove(entry) : source.update(entry, { quantity });
    }

    /**
     * Puts a Global tag on a stack's card or takes it off, which shows on every stack of the card
     *
     * @param entry the stack
     * @param tag the tag
     * @param on whether the card carries it afterwards
     *
     * @returns whether it was written
     */
    toggleTag(entry: string, tag: string, on: boolean): Promise<boolean> {
        return this.retag(entry, on ? { on: tag } : { off: tag }, () => this.options.source.assignTag(entry, tag, on));
    }

    /**
     * Puts a Global tag on a stack's card in place of another one, which shows on every stack of
     * the card
     *
     * @param entry the stack
     * @param from the tag that goes
     * @param to the tag that comes
     *
     * @returns what became of it
     */
    async replaceTag(entry: string, from: string, to: string): Promise<TagReplacement> {
        let outcome: TagReplacement = "failed";
        await this.retag(entry, { on: to, off: from }, async () => {
            outcome = await replaceTag((tag, on) => this.options.source.assignTag(entry, tag, on), from, to);
            if (outcome !== "replaced") throw new Error("the old tag stayed on the card");
        });
        return outcome;
    }

    /**
     * Shows other tags on a stack's card at once and writes them in turn
     *
     * @param entry the stack
     * @param change which tags come and go
     * @param send writes it
     *
     * @returns whether it was written
     */
    private retag(entry: string, change: TagChange, send: () => Promise<unknown>): Promise<boolean> {
        const card = this.find(entry);
        const tags = [change.on, change.off].filter((tag) => tag !== undefined);
        const step: Step = (page, query) => (card === null ? page : tagCard(page, card, change, query));
        return this.enqueue(step, null, send, card === null ? "any" : tags);
    }

    /**
     * Moves copies of a stack into another collection, with all that is known about them.
     *
     * They are filed there before they leave here, so that a move that breaks off halfway never
     * loses one. Both collections keep a place in their queue from the start, so that moves in
     * both directions at once never wait for each other.
     *
     * @param target the other collection
     * @param entry the stack
     * @param quantity how many copies
     *
     * @returns what became of them
     */
    async moveTo(target: CollectionStore, entry: ListedEntryResponse, quantity: number): Promise<Transfer> {
        const going = this.find(entry.uuid) ?? entry;
        const { uuid, printing, condition, finish, signed, acquired_at, purchase_price_cents } = going;
        const left = going.quantity - quantity;
        if (target === this || quantity < 1 || left < 0) return "refused";
        const copies = { printing, condition, finish, signed, acquired_at, purchase_price_cents, quantity };
        const turn = Promise.withResolvers<void>();
        const filed = Promise.withResolvers<boolean>();
        const gone = Promise.withResolvers<Departure>();
        let doubled = false;

        const leaving = this.enqueue(
            (page) => keepCopies(page, uuid, left),
            [printing],
            async () => {
                turn.resolve();
                if (!(await filed.promise)) throw new Error("the other collection did not take the copies");
                const departure = await this.giveUp(going, left);
                gone.resolve(departure);
                if (departure !== "gone") throw new Error("the copies did not leave");
            },
        );
        const arriving = target.receive(copies, async () => {
            await turn.promise;
            const takeBack = await target.put(copies).catch((error: unknown) => {
                filed.resolve(false);
                throw error;
            });
            filed.resolve(true);
            const departure = await gone.promise;
            if (departure === "gone") return;
            doubled =
                departure === "unknown" ||
                !(await takeBack().then(
                    () => true,
                    () => false,
                ));
            if (!doubled) throw new Error("the copies went back");
        });
        const [parted, arrived] = await Promise.all([leaving, arriving]);
        if (doubled) return "doubled";
        return parted && arrived ? "moved" : "refused";
    }

    /**
     * Takes copies out of a stack for good, and finds out whether they are out when the answer is
     * an error: the server may have done it all the same
     *
     * @param entry the stack
     * @param left how many copies stay in it
     *
     * @returns whether they are out
     */
    private async giveUp(entry: ListedEntryResponse, left: number): Promise<Departure> {
        const { uuid, printing } = entry;
        try {
            await this.leave(uuid, left);
            return "gone";
        } catch {
            const page = await this.options.source.cards(stacksOf(printing)).catch(() => null);
            if (page === null) return "unknown";
            const held = page.entries.find((one) => one.uuid === uuid)?.quantity ?? 0;
            return held > left ? "held" : "gone";
        }
    }

    /**
     * Runs a write of its own in turn, e.g. of a dialog, then everything is read again
     *
     * @param work the write
     *
     * @returns whether it was written
     */
    write(work: () => Promise<unknown>): Promise<boolean> {
        return this.enqueue(null, null, work);
    }

    /**
     * Writes what waits without waiting any longer
     *
     * @returns resolves once nothing is on its way
     */
    async flush(): Promise<void> {
        this.sendWaiting();
        await this.queue;
    }

    /** Puts the edits that wait into the queue */
    private sendWaiting() {
        if (this.pause !== null) clearTimeout(this.pause);
        this.pause = null;
        const waiting = [...this.waiting];
        this.waiting.clear();
        for (const [entry, { change, edit, before, done }] of waiting) {
            const touches = edit.printing == null || before === null ? before : [...before, edit.printing];
            void this.send(change, touches, () => this.options.source.update(entry, edit)).then((written) => {
                if (!written && this.printings.get(entry) === edit.printing) this.printings.delete(entry);
                for (const tell of done) tell(written);
            });
        }
    }

    /** Tells every listener */
    private publish() {
        for (const listener of [...this.listeners]) listener();
    }

    /**
     * Shows a change at once and writes it after everything before it
     *
     * @param step the change as it shows, `null` where only the server knows
     * @param touches the printings whose stacks it changes, `null` for any
     * @param send writes it
     * @param tags the tags it changes
     *
     * @returns whether it was written
     */
    private enqueue(
        step: Step | null,
        touches: Array<string> | null,
        send: () => Promise<unknown>,
        tags: Retagging = "none",
    ): Promise<boolean> {
        this.sendWaiting();
        if (step === null) return this.send(null, touches, send, tags);
        const change: Change = { step, written: false };
        this.changes = [...this.changes, change];
        const written = this.send(change, touches, send, tags);
        this.publish();
        return written;
    }

    /**
     * Puts a write into the queue
     *
     * @param change what already shows of it, `null` for nothing
     * @param touches the printings whose stacks it changes, `null` for any
     * @param send writes it
     * @param tags the tags it changes
     *
     * @returns whether it was written
     */
    private send(
        change: Change | null,
        touches: Array<string> | null,
        send: () => Promise<unknown>,
        tags: Retagging = "none",
    ): Promise<boolean> {
        this.pending += 1;
        const run = this.queue.then(async () => {
            let written = true;
            this.touched = touches === null || this.touched === null ? null : new Set([...this.touched, ...touches]);
            this.tagged ||= tags !== "none";
            this.retagged =
                typeof tags === "string" || this.retagged === null ? null : new Set([...this.retagged, ...tags]);
            try {
                await send();
                this.changes = this.changes.map((one) => (one === change ? { ...one, written: true } : one));
            } catch {
                written = false;
                this.retagged = null;
                this.changes = this.changes.filter((one) => one !== change);
            }
            if (this.pending === 1) await this.settle();
            this.pending -= 1;
            this.publish();
            return written;
        });
        this.queue = run;
        return run;
    }

    /** Makes what was written part of the pages, then has everything about the collection read again */
    private async settle(): Promise<void> {
        const { client, uuid } = this.options;
        const { touched, tagged, retagged } = this;
        this.touched = new Set();
        this.tagged = false;
        this.retagged = new Set();
        const isOutdated = ({ queryKey }: { queryKey: QueryKey }) => {
            const about = cardsQueryOf(queryKey)?.printing;
            return about == null || touched === null || touched.has(about);
        };
        const cards = { queryKey: collectionKey(uuid, "cards"), predicate: isOutdated };
        await client.cancelQueries(cards);
        const written = this.changes.filter((change) => change.written);
        for (const [key, page] of client.getQueriesData<ListCardsResponse | null>(cards)) {
            if (page == null) continue;
            const query = cardsQueryOf(key)!;
            client.setQueryData(
                key,
                written.reduce((result, change) => change.step(result, query), page),
            );
        }
        this.changes = this.changes.filter((change) => !written.includes(change));
        if (tagged) void outdateTags(client, undefined, (query) => keepsItsCards(query, uuid, retagged));
        else void client.invalidateQueries({ queryKey: collectionKey(uuid), predicate: isOutdated });
        void outdateSourcing(client);
        this.outdateLists();
    }

    /** Has the lists of collections read again in a moment, which show the count and the value of each */
    private outdateLists() {
        if (this.listsTimer !== null) clearTimeout(this.listsTimer);
        this.listsTimer = setTimeout(() => {
            this.listsTimer = null;
            void this.options.client.invalidateQueries({ queryKey: COLLECTIONS_KEY });
        }, LISTS_DELAY);
    }
}

/** Keeps every collection that was opened, each one once */
export class CollectionStores {
    private readonly stores = new Map<string, CollectionStore>();
    private readonly make: (uuid: string) => CollectionStore;

    /**
     * Starts without any collection
     *
     * @param make opens a collection
     */
    constructor(make: (uuid: string) => CollectionStore) {
        this.make = make;
    }

    /**
     * An open collection
     *
     * @param uuid the collection
     *
     * @returns its store, the same for the same collection
     */
    of(uuid: string): CollectionStore {
        const found = this.stores.get(uuid);
        if (found !== undefined) return found;
        const store = this.make(uuid);
        this.stores.set(uuid, store);
        return store;
    }

    /**
     * Writes what waits in any of them
     *
     * @returns resolves once nothing is on its way
     */
    async flush(): Promise<void> {
        await Promise.all([...this.stores.values()].map((store) => store.flush()));
    }
}
