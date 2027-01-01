/**
 * An open deck, shared by every Tab that shows it: a change shows at once in all of them, is written
 * after the ones before it, and is taken back when the server refuses it. Knows nothing of React.
 */

import { QueryObserver } from "@tanstack/react-query";
import type { QueryClient } from "@tanstack/react-query";
import type {
    CreateDeckTagRequest,
    DeckCardResponse,
    DeckResponse,
    DeckRole,
    DeckTagResponse,
    DeckZone,
    UpdateDeckTagRequest,
} from "src/api/generated";
import { canBeCommander, canPair, partnerWith } from "src/utils/commander";
import { zoneEntryOf } from "src/utils/deck-entry";
import { deckRights, tagWritable } from "src/utils/deck-rights";
import type { DeckRights } from "src/utils/deck-rights";
import { defaultFoil } from "src/utils/default-finish";
import type { Printing } from "src/utils/scryfall";
import { catalogCard } from "src/workspace/deck/catalog-card";
import {
    addCopies,
    alike,
    assignTag,
    changeEntry,
    dropTag,
    moveCopies,
    putEntry,
    recordChange,
    setSettings,
    updateTag,
} from "src/workspace/deck/deck-content";
import type { DeckContent, DeckHead, EntryKey, EntryPatch, NewCopies } from "src/workspace/deck/deck-content";
import type { DeckSource, DeckWrites } from "src/workspace/deck/deck-source";
import { deckKey, deckQueryKey, readDeckQueryKey } from "src/workspace/deck/deck-key";
import { outdateCollections, outdateDeckLists, outdateTags } from "src/workspace/outdated";
import type { SubjectRef } from "src/workspace/subjects";
import { replaceTag } from "src/workspace/tag-replacement";
import type { TagReplacement } from "src/workspace/tag-replacement";

/** Looks printings up, where a rule needs the card's text */
export type PrintingLookup = {
    /** The printings by their ids, without the ones nobody knows */
    resolve: (ids: Array<string>) => Promise<Map<string, Printing>>;
    /** The cards of exactly this name */
    search: (name: string) => Promise<Array<Printing>>;
};

/** What became of a card that was added */
export type AddOutcome =
    /** It is in the zone it was added to, in Commander also when it could have led but does not */
    | { kind: "filed" }
    /** The zone's own rules refused it */
    | { kind: "refused" }
    /** The server refused it, which it has already said */
    | { kind: "failed" }
    /** It went into the command zone instead, maybe with the partner it names, maybe beside another commander */
    | { kind: "led"; entries: Array<string>; joins: string | null; partner: string | null };

/** What became of a card that was moved */
export type MoveOutcome = "moved" | "refused" | "failed";

/** The ways to change a deck, each answers whether it was written */
export type EditActions = {
    /** Adds one copy; in Commander a card that can lead goes into the command zone where that fits */
    add: (printing: Printing, options: { zone: DeckZone; anyPrinting?: boolean }) => Promise<AddOutcome>;
    /** Puts copies in as they are, e.g. from another deck, without the rules of `add` */
    putCopies: (copies: NewCopies) => Promise<boolean>;
    /** Puts several cards in as one Deck change, which one undo takes back, e.g. what the advisor fills in */
    fill: (copies: Array<NewCopies>) => Promise<boolean>;
    /** Puts a removed Deck entry back, with its finish and tags */
    restore: (entry: DeckCardResponse) => Promise<boolean>;
    /** Sets the number of copies, none removes the Deck entry */
    setQuantity: (entry: string, quantity: number) => Promise<boolean>;
    /** Removes a Deck entry */
    remove: (entry: string) => Promise<boolean>;
    /** Moves a Deck entry to another zone, all of its copies unless told how many */
    moveTo: (entry: string, zone: DeckZone, quantity?: number) => Promise<MoveOutcome>;
    /** Whether the format has room for a card in a zone, which only the command zone is strict about */
    fits: (printing: string, zone: DeckZone) => Promise<boolean>;
    /** Changes the finish */
    setFoil: (entry: string, foil: boolean) => Promise<boolean>;
    /** Changes the printing */
    setPrinting: (entry: string, printing: Printing) => Promise<boolean>;
    /** Swaps copies of a Deck entry for another card in the same zone */
    swap: (entry: string, coming: { printing: Printing; quantity: number; foil?: boolean }) => Promise<boolean>;
    /** Puts a tag on a card or takes it off; `false` as well for a tag the reader may not assign, see `tagWritable` */
    toggleTag: (entry: string, tag: string, on: boolean) => Promise<boolean>;
    /** Puts a tag on a card in place of another one; `failed` as well where the reader may not assign both */
    replaceTag: (entry: string, from: string, to: string) => Promise<TagReplacement>;
    /** Creates tags */
    createTags: (tags: Array<CreateDeckTagRequest>) => Promise<boolean>;
    /** Changes a tag */
    updateTag: (tag: string, request: UpdateDeckTagRequest) => Promise<boolean>;
    /** Deletes a tag */
    deleteTag: (tag: string) => Promise<boolean>;
    /** Sets the bracket claim */
    setBracket: (bracket: number | null) => Promise<boolean>;
    /** Runs a write of its own in turn, e.g. of a dialog, then the deck is read back */
    write: (work: () => Promise<unknown>) => Promise<boolean>;
};

/** What only the owner does with a deck */
export type OwnerActions = {
    /** Undoes the latest Deck change, once those on their way are written */
    undo: () => Promise<boolean>;
    /** Applies the latest undone Deck change again */
    redo: () => Promise<boolean>;
    /** Resets the deck to a point of its Deck history */
    resetTo: (change: string) => Promise<boolean>;
    /** Names a point of the Deck history */
    setCheckpoint: (change: string, name: string) => Promise<boolean>;
    /** Takes the name off a point of the Deck history */
    removeCheckpoint: (change: string) => Promise<boolean>;
    /** Files the deck in a folder, `null` for none */
    setFolder: (folder: string | null) => Promise<boolean>;
};

/** A deck that is open, with every change shown that is on its way */
export type OpenDeck = {
    status: "ready";
    /** What is known about it whoever reads it */
    deck: DeckHead;
    /** Everything a member reads about it, `null` for a reader without a role */
    member: DeckResponse | null;
    /** The Deck entries */
    cards: Array<DeckCardResponse>;
    /** The tags on offer */
    tags: Array<DeckTagResponse>;
    /** The reader's role, `null` for none */
    role: DeckRole | null;
    /** What that role allows */
    rights: DeckRights;
    /** Whether changes are on their way to the server */
    saving: boolean;
    /** Whether there is a Deck change to undo, always `false` without the Deck history */
    canUndo: boolean;
    /** Whether there is an undone Deck change to redo */
    canRedo: boolean;
    /** The ways to change it, `null` for a reader who may not */
    edit: EditActions | null;
    /** What only its owner does, `null` for everybody else */
    own: OwnerActions | null;
};

/** A deck a Tab shows: being read, not readable right now, gone, or open */
export type DeckState = { status: "loading" } | { status: "failed" } | { status: "gone" } | OpenDeck;

/** What a {@link DeckStore} is made from */
export type DeckStoreOptions = {
    /** Tells the deck apart, see `deckKey` */
    key: string;
    /** Where it is read from and written to */
    source: DeckSource;
    /** Keeps what was read */
    client: QueryClient;
    /** Looks printings up */
    catalog: PrintingLookup;
};

/** One step from a deck to a changed deck */
type Step = (content: DeckContent) => DeckContent;

/** A change on top of what was read last */
type Change = {
    /** Applies it; once written it changes nothing when applied to a deck that already has it */
    step: Step;
    /** Whether the server has it */
    written: boolean;
};

/** What a write changes beyond the deck: the card-wide tags, or where cards lie */
type Reach = "tags" | "cards";

/** Which deck lists a write makes outdated: at once, in a moment, or none */
type Lists = "now" | "soon" | "none";

/** How long after a card changed the deck lists are read again, in ms */
const LISTS_DELAY = 1000;

/** Stands for a write to a Deck entry the server never got */
class NeverFiled extends Error {}

/** Holds one open deck and changes it */
export class DeckStore {
    private readonly options: DeckStoreOptions;
    private readonly observer: QueryObserver<DeckContent | null>;
    private readonly queryKey: Array<string>;
    private readonly listeners = new Set<() => void>();
    private readonly watchers = new Set<(open: OpenDeck) => void>();
    private readonly filed = new Map<string, string>();
    private readonly unnamed = new Map<string, EntryKey>();
    private readonly editing: EditActions;
    private readonly owning: OwnerActions;
    private changes: Array<Change> = [];
    private queue: Promise<unknown> = Promise.resolve();
    private pending = 0;
    private readings = 0;
    private temporary = 0;
    private reached = new Set<Reach>();
    private hidden = 0;
    private lists: Lists = "none";
    private listsTimer: ReturnType<typeof setTimeout> | null = null;
    private unobserve: (() => void) | null = null;
    private basis: { read: DeckContent | null | undefined; changes: Array<Change>; content: DeckContent | null } = {
        read: undefined,
        changes: [],
        content: null,
    };
    private state: DeckState;

    /**
     * Opens a deck; it is read once somebody listens
     *
     * @param options the deck and what it is read with
     */
    constructor(options: DeckStoreOptions) {
        this.options = options;
        this.queryKey = deckQueryKey(options.key, "content");
        this.observer = new QueryObserver<DeckContent | null>(options.client, {
            queryKey: this.queryKey,
            queryFn: this.read,
            refetchOnMount: "always",
        });
        this.editing = {
            add: (printing, { zone, anyPrinting }) => this.add(printing, zone, anyPrinting ?? false),
            putCopies: (copies) => this.putCopies(copies),
            fill: (copies) => this.fill(copies),
            restore: ({ printing, quantity, zone, foil, card, tags }) =>
                this.putCopies({ printing, quantity, zone, foil, card, tags }),
            setQuantity: (entry, quantity) => this.change(entry, { quantity }),
            remove: (entry) => this.change(entry, { quantity: 0 }),
            moveTo: (entry, zone, quantity) => this.moveTo(entry, zone, quantity),
            fits: async (printing, zone) => this.fits(printing, zone),
            setFoil: (entry, foil) => this.change(entry, { foil }),
            setPrinting: (entry, printing) =>
                this.change(entry, { printing: printing.id, card: catalogCard(printing) }),
            swap: (entry, coming) => this.swap(entry, coming),
            toggleTag: async (entry, tag, on) =>
                this.mayAssign(tag) &&
                this.enqueue(
                    (content) => assignTag(content, this.real(entry), tag, on),
                    async (writes) =>
                        this.tagging(writes.assignTag(await this.filedAs(entry), tag, on), this.isCardWide(tag)),
                    "none",
                ),
            replaceTag: (entry, from, to) => this.replaceTag(entry, from, to),
            createTags: (tags) =>
                this.enqueue(null, async (writes) => {
                    for (const tag of tags) await this.tagging(writes.createTag(tag), tag.global === true);
                }),
            updateTag: (tag, request) => {
                const cardWide = this.isCardWide(tag) || request.global === true;
                return this.enqueue(
                    (content) => updateTag(content, tag, request),
                    (writes) => this.tagging(writes.updateTag(tag, request), cardWide),
                    "none",
                );
            },
            deleteTag: (tag) => {
                const cardWide = this.isCardWide(tag);
                return this.enqueue(
                    (content) => dropTag(content, tag),
                    (writes) => this.tagging(writes.deleteTag(tag), cardWide),
                    "none",
                );
            },
            setBracket: (bracket) =>
                this.enqueue(
                    (content) => recordChange(setSettings(content, { bracket })),
                    (writes) => writes.setBracket(bracket),
                    "now",
                ),
            write: (work) =>
                this.enqueue(
                    null,
                    () => {
                        this.reached.add("cards");
                        return work();
                    },
                    "now",
                ),
        };
        this.owning = {
            undo: () => this.step("can_undo", (writes) => writes.undo()),
            redo: () => this.step("can_redo", (writes) => writes.redo()),
            resetTo: (change) => this.enqueue(null, (writes) => writes.reset(change), "now"),
            setCheckpoint: (change, name) => this.enqueue(null, (writes) => writes.setCheckpoint(change, name), "none"),
            removeCheckpoint: (change) => this.enqueue(null, (writes) => writes.removeCheckpoint(change), "none"),
            setFolder: (folder) =>
                this.enqueue(
                    (content) => setSettings(content, { folder }),
                    (writes) => writes.setFolder(folder),
                    "now",
                ),
        };
        this.state = this.compute();
    }

    /** @returns the deck as it is right now, the same object until something changes */
    getState = (): DeckState => this.state;

    /**
     * Listens to the deck; the first listener has it read again
     *
     * @param listener called after a change
     *
     * @returns the way to stop listening
     */
    subscribe = (listener: () => void): (() => void) => {
        this.listeners.add(listener);
        this.attend();
        if (this.unobserve === null) {
            this.unobserve = this.observer.subscribe(() => this.publish());
            this.publish();
        }
        return () => {
            this.listeners.delete(listener);
            this.attend();
            if (this.listeners.size > 0) return;
            this.unobserve?.();
            this.unobserve = null;
        };
    };

    /**
     * Notes that one of the listeners cannot be seen right now. While nobody sees the deck, what
     * others change about it is read once somebody does.
     *
     * @returns the way to say that it can be seen again
     */
    hide = (): (() => void) => {
        this.hidden += 1;
        this.attend();
        return () => {
            this.hidden -= 1;
            this.attend();
        };
    };

    /** Follows readings only while a listener sees the deck, and catches up once one does again */
    private attend() {
        this.observer.setOptions({ ...this.observer.options, enabled: this.listeners.size > this.hidden });
    }

    /**
     * Watches what the server has: told once the deck is read and nothing is on its way, now and
     * after every change. Unlike a listener it never has the deck read.
     *
     * @param watcher called with the deck
     *
     * @returns the way to stop watching
     */
    watch = (watcher: (open: OpenDeck) => void): (() => void) => {
        this.watchers.add(watcher);
        if (this.state.status === "ready" && this.settled()) watcher(this.state);
        return () => void this.watchers.delete(watcher);
    };

    /** @returns whether what shows is what the server answered last */
    private settled(): boolean {
        return this.pending === 0 && this.changes.length === 0;
    }

    /** Reads the deck and everything derived from it again, e.g. after reading it failed */
    reload = async (): Promise<void> => {
        await this.readBack();
    };

    /**
     * Reads the deck; what was written before it started is part of the answer
     *
     * @returns the deck, `null` when it is gone
     */
    private readonly read = async (): Promise<DeckContent | null> => {
        const reading = ++this.readings;
        const written = this.changes.filter((change) => change.written);
        const content = await this.options.source.read();
        this.recognize(content);
        if (reading === this.readings) this.changes = this.changes.filter((change) => !written.includes(change));
        return content;
    };

    /**
     * The deck as it was read last, with changes on top
     *
     * @param changes the changes
     *
     * @returns the deck, `null` while there is none
     */
    private contentWith(changes: Array<Change>): DeckContent | null {
        const read = this.options.client.getQueryData<DeckContent | null>(this.queryKey);
        return read == null ? null : changes.reduce((content, change) => change.step(content), read);
    }

    /** @returns the deck as the server has it by now, without the changes still on their way */
    private written(): DeckContent | null {
        return this.contentWith(this.changes.filter((change) => change.written));
    }

    /** @returns the state after the latest reading and changes */
    private compute(): DeckState {
        const read = this.options.client.getQueryData<DeckContent | null>(this.queryKey);
        if (read === undefined) return { status: this.observer.getCurrentResult().isError ? "failed" : "loading" };
        if (read === null) return { status: "gone" };
        if (this.basis.read !== read || this.basis.changes !== this.changes) {
            this.basis = { read, changes: this.changes, content: this.contentWith(this.changes) };
        }
        const content = this.basis.content ?? read;
        const role = content.member?.role ?? null;
        const rights = deckRights(role);
        const writable = this.options.source.writes !== null;
        return {
            status: "ready",
            ...content,
            role,
            rights,
            saving: this.pending > 0,
            canUndo: rights.owner && content.member?.can_undo === true,
            canRedo: rights.owner && content.member?.can_redo === true,
            edit: rights.edit && writable ? this.editing : null,
            own: rights.owner && writable ? this.owning : null,
        };
    }

    /** Tells every listener, where something changed */
    private publish() {
        const next = this.compute();
        const same =
            next.status === this.state.status &&
            (next.status !== "ready" ||
                (this.state.status === "ready" &&
                    next.deck === this.state.deck &&
                    next.cards === this.state.cards &&
                    next.tags === this.state.tags &&
                    next.saving === this.state.saving));
        if (same) return;
        this.state = next;
        for (const listener of [...this.listeners]) listener();
        if (next.status === "ready" && this.settled()) for (const watcher of [...this.watchers]) watcher(next);
    }

    /**
     * Shows a change at once and writes it after the ones before it
     *
     * @param step the change as it shows, `null` where only the server knows
     * @param send writes it; a step it answers replaces the first one, with what the server said
     * @param lists which deck lists it makes outdated
     *
     * @returns whether it was written
     */
    private enqueue(
        step: Step | null,
        send: (writes: DeckWrites) => Promise<unknown>,
        lists: Lists = "soon",
    ): Promise<boolean> {
        const { writes } = this.options.source;
        if (writes === null) return Promise.resolve(false);
        const change: Change | null = step === null ? null : { step, written: false };
        if (change !== null) this.changes = [...this.changes, change];
        this.pending += 1;
        this.publish();

        const run = this.queue.then(async () => {
            let written = true;
            try {
                const settled = await send(writes);
                const next = { step: typeof settled === "function" ? (settled as Step) : change?.step, written: true };
                this.changes = this.changes.map((one) =>
                    one === change ? { ...one, ...next, step: next.step! } : one,
                );
                if (this.lists !== "now" && lists !== "none") this.lists = lists;
            } catch {
                written = false;
                this.changes = this.changes.filter((one) => one !== change);
            }
            this.pending -= 1;
            this.publish();
            return written;
        });
        this.queue = run.then(() => (this.pending === 0 ? this.readBack() : undefined));
        return run;
    }

    /**
     * Whether a tag sits on the card in all decks and collections, not in this deck alone
     *
     * @param tag the tag
     *
     * @returns whether it does, also for one that is not known here
     */
    private isCardWide(tag: string): boolean {
        const tags = this.state.status === "ready" ? this.state.tags : [];
        return tags.find((one) => one.uuid === tag)?.deck == null;
    }

    /**
     * Whether the reader may put a tag on a card and take it off
     *
     * @param tag the tag
     *
     * @returns whether they may; one nobody knows here is left to the server
     */
    private mayAssign(tag: string): boolean {
        if (this.state.status !== "ready") return false;
        const { rights, tags } = this.state;
        const known = tags.find((one) => one.uuid === tag);
        return known === undefined || tagWritable(rights, known);
    }

    /**
     * Puts a tag on a card in place of another one
     *
     * @param entry the Deck entry
     * @param from the tag that goes
     * @param to the tag that comes
     *
     * @returns what became of it
     */
    private async replaceTag(entry: string, from: string, to: string): Promise<TagReplacement> {
        if (!this.mayAssign(from) || !this.mayAssign(to)) return "failed";
        const added: Step = (content) => assignTag(content, this.real(entry), to, true);
        let outcome: TagReplacement = "failed";
        const written = await this.enqueue(
            (content) => assignTag(added(content), this.real(entry), from, false),
            async (writes) => {
                const filed = await this.filedAs(entry);
                const assign = (tag: string, on: boolean) =>
                    this.tagging(writes.assignTag(filed, tag, on), this.isCardWide(tag));
                outcome = await replaceTag(assign, from, to);
                return outcome === "added" ? added : undefined;
            },
            "none",
        );
        return written ? outcome : "failed";
    }

    /**
     * Notes that a write also changes a card-wide tag
     *
     * @param work the write
     * @param cardWide whether it does
     *
     * @returns the write
     */
    private tagging(work: Promise<unknown>, cardWide: boolean): Promise<unknown> {
        if (cardWide) this.reached.add("tags");
        return work;
    }

    /** Reads the deck and what is derived from it again, once nothing is on its way */
    private async readBack(): Promise<void> {
        const { client, key } = this.options;
        void client.invalidateQueries({
            queryKey: deckQueryKey(key),
            predicate: ({ queryKey }) => readDeckQueryKey(queryKey).part !== "content",
        });
        if (this.reached.has("tags")) void outdateTags(client, key);
        if (this.reached.has("cards")) void outdateCollections(client, key);
        this.reached.clear();
        this.outdateLists();
        await client.cancelQueries({ queryKey: this.queryKey, exact: true });
        await client
            .fetchQuery({ queryKey: this.queryKey, queryFn: this.read, staleTime: 0, retry: false })
            .catch(() => undefined);
        this.publish();
    }

    /** Has the deck lists read again, which show the name, the count and the value of every deck */
    private outdateLists() {
        if (this.lists === "none") return;
        const delay = this.lists === "now" ? 0 : LISTS_DELAY;
        this.lists = "none";
        if (this.listsTimer !== null) clearTimeout(this.listsTimer);
        this.listsTimer = setTimeout(() => {
            this.listsTimer = null;
            void outdateDeckLists(this.options.client);
        }, delay);
    }

    /**
     * What a Deck entry is called by now: one that was new gets its uuid from the server
     *
     * @param entry the uuid it is known by
     *
     * @returns its uuid
     */
    private real(entry: string): string {
        return this.filed.get(entry) ?? entry;
    }

    /**
     * The uuid the server knows a Deck entry by. One that was filled in is told by the cards alone,
     * which are read for it where that has not happened yet.
     *
     * @param entry the uuid it is known by here
     *
     * @returns its uuid
     */
    private async filedAs(entry: string): Promise<string> {
        if (this.unnamed.has(entry)) this.recognize(await this.options.source.read());
        const real = this.real(entry);
        if (real.startsWith("new:")) throw new NeverFiled();
        return real;
    }

    /**
     * Finds the Deck entries that were filled in among the server's cards
     *
     * @param content the deck as the server has it
     */
    private recognize(content: DeckContent | null) {
        for (const [uuid, key] of this.unnamed) {
            const found = content?.cards.find((entry) => alike(entry, key));
            if (found === undefined) continue;
            this.filed.set(uuid, found.uuid);
            this.unnamed.delete(uuid);
        }
    }

    /**
     * Changes a Deck entry
     *
     * @param entry the Deck entry
     * @param patch what changes
     *
     * @returns whether it was written
     */
    private change(entry: string, patch: EntryPatch): Promise<boolean> {
        const { card: _, ...request } = patch;
        return this.enqueue(
            (content) => {
                const next = changeEntry(content, this.real(entry), patch);
                return next === content ? content : recordChange(next);
            },
            async (writes) => {
                const uuid = await this.filedAs(entry);
                if (patch.quantity !== undefined && patch.quantity < 1) await writes.remove(uuid);
                else await writes.update(uuid, request);
            },
        );
    }

    /**
     * Puts copies in and takes over the Deck entry the server answers. Card-wide tags are not the
     * reader's to put back on a deck of somebody else, where the card never lost them.
     *
     * @param copies the copies
     *
     * @returns whether it was written
     */
    private putCopies(copies: NewCopies): Promise<boolean> {
        const uuid = `new:${++this.temporary}`;
        const { rights, tags: known } = this.state.status === "ready" ? this.state : { rights: null, tags: [] };
        const writable = known.filter((tag) => rights !== null && tagWritable(rights, tag)).map((tag) => tag.uuid);
        return this.enqueue(
            (content) => recordChange(addCopies(content, { ...copies, uuid })),
            async (writes) => {
                const { card, tags = [], ...request } = copies;
                const answer = await writes.add(request);
                this.filed.set(uuid, answer.uuid);
                for (const tag of tags) if (writable.includes(tag)) await writes.assignTag(answer.uuid, tag, true);
                return (content: DeckContent) => recordChange(putEntry(content, { ...answer, card, tags }));
            },
        );
    }

    /**
     * Puts several cards in with one request
     *
     * @param copies the copies of each
     *
     * @returns whether it was written
     */
    private fill(copies: Array<NewCopies>): Promise<boolean> {
        const coming = copies.map((one) => ({ ...one, uuid: `new:${++this.temporary}` }));
        return this.enqueue(
            (content) =>
                recordChange(
                    coming.reduce((held, one) => addCopies(held, { ...one, uuid: this.real(one.uuid) }), content),
                ),
            async (writes) => {
                await writes.fill(
                    copies.map(({ printing, quantity, zone, foil }) => ({ printing, quantity, zone, foil })),
                );
                for (const { uuid, printing, zone, foil } of coming) this.unnamed.set(uuid, { printing, zone, foil });
            },
        );
    }

    /**
     * Adds one copy of a card
     *
     * @param printing the card
     * @param zone the zone it goes into
     * @param anyPrinting whether a Deck entry of the card in another printing takes the copy
     *
     * @returns what became of it
     */
    private async add(printing: Printing, zone: DeckZone, anyPrinting: boolean): Promise<AddOutcome> {
        if (this.state.status !== "ready") return { kind: "failed" };
        const { deck, cards } = this.state;
        const commander = deck.format === "commander";
        if (commander && zone === "Commander" && !canBeCommander(printing)) return { kind: "refused" };

        const leaders = cards.filter((entry) => entry.zone === "Commander").length;
        const known = cards.some((entry) => entry.card?.name === printing.name);
        const mayLead = canBeCommander(printing) && !known && (cards.length === 0 || leaders === 1);
        if (commander && zone === "Main" && mayLead) return this.lead(printing);

        const found = anyPrinting
            ? zoneEntryOf(cards, zone, printing)
            : cards.find((entry) => entry.zone === zone && entry.printing === printing.id);
        const written = await (found === undefined
            ? this.putCopies({ ...oneCopy(printing), zone })
            : this.change(found.uuid, { quantity: found.quantity + 1 }));
        return { kind: written ? "filed" : "failed" };
    }

    /**
     * Adds a card that can lead a Commander deck: into the command zone of an empty deck or beside
     * the one commander it pairs with, else into the main deck. Decided once everything added before
     * it is in.
     *
     * @param printing the card
     *
     * @returns what became of it
     */
    private async lead(printing: Printing): Promise<AddOutcome> {
        const { catalog } = this.options;
        const entries: Array<string> = [];
        let joins: string | null = null;
        let partner: string | null = null;

        const file = async (writes: DeckWrites, coming: Printing, zone: DeckZone) => {
            const { card, ...copies } = oneCopy(coming);
            const answer = await writes.add({ ...copies, zone });
            const step = (content: DeckContent) => recordChange(putEntry(content, { ...answer, card }));
            this.changes = [...this.changes, { step, written: true }];
            if (zone === "Commander") entries.push(answer.uuid);
            this.publish();
        };

        const written = await this.enqueue(null, async (writes) => {
            const cards = this.written()?.cards ?? [];
            const leaders = cards.filter((entry) => entry.zone === "Commander");
            if (leaders.length === 1 && !cards.some((entry) => entry.card?.name === printing.name)) {
                const leader = (await catalog.resolve([leaders[0].printing])).get(leaders[0].printing);
                if (leader !== undefined && canPair(leader, printing)) joins = leader.name;
            }
            await file(writes, printing, cards.length === 0 || joins !== null ? "Commander" : "Main");
            const named = cards.length === 0 ? partnerWith(printing) : null;
            const [found] = named === null ? [] : await catalog.search(named).catch(() => []);
            if (found === undefined) return;
            await file(writes, found, "Commander");
            partner = found.name;
        });
        if (entries.length > 0) return { kind: "led", entries, joins, partner };
        return { kind: written ? "filed" : "failed" };
    }

    /**
     * Whether a card may go into a zone of the deck
     *
     * @param id the printing
     * @param zone the zone
     *
     * @returns whether the format has the zone and, in Commander, the card can lead from it; only
     *   that has to be looked up
     */
    private fits(id: string, zone: DeckZone): boolean | Promise<boolean> {
        if (this.state.status !== "ready" || this.state.deck.format !== "commander") return true;
        if (zone === "Side") return false;
        if (zone !== "Commander") return true;
        return this.options.catalog.resolve([id]).then((found) => {
            const printing = found.get(id);
            return printing !== undefined && canBeCommander(printing);
        });
    }

    /**
     * Moves a Deck entry to another zone, where the format has it
     *
     * @param entry the Deck entry
     * @param zone the zone
     * @param quantity how many copies, all of them when left out
     *
     * @returns what became of it
     */
    private async moveTo(entry: string, zone: DeckZone, quantity = Infinity): Promise<MoveOutcome> {
        if (this.state.status !== "ready") return "failed";
        const going = this.state.cards.find((candidate) => candidate.uuid === this.real(entry));
        if (going === undefined) return "failed";
        const fits = this.fits(going.printing, zone);
        if (!(typeof fits === "boolean" ? fits : await fits)) return "refused";
        const written = await (quantity < going.quantity
            ? this.moveSome(entry, zone, quantity)
            : this.change(entry, { zone }));
        return written ? "moved" : "failed";
    }

    /**
     * Moves some copies of a Deck entry to another zone as one Deck change
     *
     * @param entry the Deck entry
     * @param zone the zone
     * @param quantity how many copies, fewer than it holds
     *
     * @returns whether it was written
     */
    private moveSome(entry: string, zone: DeckZone, quantity: number): Promise<boolean> {
        const uuid = `new:${++this.temporary}`;
        return this.enqueue(
            (content) => {
                const next = moveCopies(content, this.real(entry), { zone, quantity, uuid });
                return next === content ? content : recordChange(next);
            },
            async (writes) => {
                const going = this.written()?.cards.find((candidate) => candidate.uuid === this.real(entry));
                const answer = await writes.move(await this.filedAs(entry), { zone, quantity });
                this.filed.set(uuid, answer.uuid);
                if (going === undefined) return undefined;
                const left = going.quantity - quantity;
                return (content: DeckContent) => {
                    const onto = content.cards.find((candidate) => candidate.uuid === answer.uuid);
                    const tags = [...new Set([...(onto?.tags ?? []), ...going.tags])];
                    const rest = changeEntry(content, going.uuid, { quantity: left });
                    return recordChange(putEntry(rest, { ...answer, card: going.card, tags }));
                };
            },
        );
    }

    /**
     * Swaps copies of a Deck entry for another card in the same zone
     *
     * @param entry the Deck entry giving up copies
     * @param coming the card coming in
     * @param coming.printing its printing
     * @param coming.quantity how many copies
     * @param coming.foil whether they are foil, by default what the printing was made in
     *
     * @returns whether it was written
     */
    private swap(
        entry: string,
        { printing, quantity, foil }: { printing: Printing; quantity: number; foil?: boolean },
    ): Promise<boolean> {
        const going =
            this.state.status === "ready"
                ? this.state.cards.find((candidate) => candidate.uuid === this.real(entry))
                : undefined;
        if (going === undefined) return Promise.resolve(false);
        const uuid = `new:${++this.temporary}`;
        const left = Math.max(0, going.quantity - quantity);
        const copy = oneCopy(printing);
        const copies = { ...copy, quantity, foil: foil ?? copy.foil };
        const giveUp: Step = (content) => changeEntry(content, this.real(entry), { quantity: left });
        return this.enqueue(
            (content) => recordChange(addCopies(giveUp(content), { ...copies, zone: going.zone, uuid })),
            async (writes) => {
                const { card, ...request } = copies;
                const answer = await writes.swap(await this.filedAs(entry), request);
                this.filed.set(uuid, answer.uuid);
                return (content: DeckContent) => recordChange(putEntry(giveUp(content), { ...answer, card }));
            },
        );
    }

    /**
     * Undoes or redoes a Deck change, once everything on its way is written
     *
     * @param possible what says whether there is one
     * @param send undoes or redoes it
     *
     * @returns whether that worked
     */
    private step(
        possible: "can_undo" | "can_redo",
        send: (writes: DeckWrites) => ReturnType<DeckWrites["undo"]>,
    ): Promise<boolean> {
        return this.enqueue(null, async (writes) => {
            if (this.written()?.member?.[possible] !== true) return;
            const flags = await send(writes);
            this.changes = [...this.changes, { step: (content) => setSettings(content, flags), written: true }];
        });
    }
}

/**
 * One copy of a card in the finish it is filed in when nothing says which
 *
 * @param printing the card
 *
 * @returns the copy, without a zone
 */
function oneCopy(printing: Printing): Omit<NewCopies, "zone" | "tags"> {
    return {
        printing: printing.id,
        quantity: 1,
        foil: defaultFoil(printing.finishes),
        card: catalogCard(printing),
    };
}

/** The open decks of one Workspace: every Tab of a deck gets the same one */
export class DeckStores {
    private readonly stores = new Map<string, DeckStore>();
    private readonly make: (ref: SubjectRef) => DeckStore;

    /**
     * Starts without any deck
     *
     * @param make opens a deck
     */
    constructor(make: (ref: SubjectRef) => DeckStore) {
        this.make = make;
    }

    /**
     * An open deck
     *
     * @param ref the deck
     *
     * @returns its store, the same for the same deck
     */
    of(ref: SubjectRef): DeckStore {
        const key = deckKey(ref);
        const found = this.stores.get(key);
        if (found !== undefined) return found;
        const store = this.make(ref);
        this.stores.set(key, store);
        return store;
    }
}
