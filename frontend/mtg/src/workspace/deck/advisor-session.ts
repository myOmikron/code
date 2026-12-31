/**
 * What the advisor Tabs of a deck share beside the deck itself: the settings, the cards the reader
 * took from the advisor, and which questions were asked. With it they all ask the graph the same
 * question, which is then answered once. Knows nothing of React.
 */

import type { QueryClient } from "@tanstack/react-query";
import type { AdvisorSettings } from "src/utils/advisor-settings";

/** The questions the advisor asks by itself, each once per deck while the Workspace is open */
export type AdvisorQuestion = "setup" | "plateau" | "debrief";

/** What was taken from the advisor so far */
export type AdvisorSessionState = {
    /** The oracle ids of the cards the reader took, which it no longer suggests nor argues against */
    accepted: Array<string>;
};

/** What an {@link AdvisorSession} is made from */
export type AdvisorSessionOptions = {
    /** The deck's uuid */
    deck: string;
    /** Keeps the settings that were read */
    client: QueryClient;
    /** Writes the settings */
    save: (settings: AdvisorSettings) => Promise<unknown>;
};

/**
 * Where a deck's advisor settings are kept, for both layouts
 *
 * @param deck the deck's uuid
 *
 * @returns the query key
 */
export function advisorSettingsKey(deck: string): Array<string> {
    return ["advisor-settings", deck];
}

/**
 * A date some days from now, as the settings keep it
 *
 * @param days how many days ahead
 * @param now the present, in ms
 *
 * @returns the timestamp
 */
export function daysFromNow(days: number, now: number): string {
    return new Date(now + days * 24 * 60 * 60 * 1000).toISOString();
}

/** The advisor of one deck, as all its Tabs share it */
export class AdvisorSession {
    private readonly options: AdvisorSessionOptions;
    private readonly listeners = new Set<() => void>();
    private readonly asked = new Set<AdvisorQuestion>();
    private state: AdvisorSessionState = { accepted: [] };
    private unwritten: AdvisorSettings | null = null;
    private writing = false;

    /**
     * Starts with nothing taken and nothing asked
     *
     * @param options the deck and where its settings are kept
     */
    constructor(options: AdvisorSessionOptions) {
        this.options = options;
    }

    /** @returns what was taken so far, the same object until something changes */
    getState = (): AdvisorSessionState => this.state;

    /**
     * Listens to what is taken
     *
     * @param listener called after a change
     *
     * @returns the way to stop listening
     */
    subscribe = (listener: () => void): (() => void) => {
        this.listeners.add(listener);
        return () => this.listeners.delete(listener);
    };

    /**
     * Changes the settings: they show at once, and the latest are written once nothing is on its
     * way. Without effect until they were read.
     *
     * @param update makes the new settings of the current ones
     */
    change(update: (settings: AdvisorSettings) => AdvisorSettings) {
        const { client, deck } = this.options;
        const key = advisorSettingsKey(deck);
        const held = client.getQueryData<AdvisorSettings>(key);
        if (held === undefined) return;
        const next = update(held);
        if (next === held) return;
        client.setQueryData(key, next);
        this.unwritten = next;
        if (!this.writing) void this.write();
    }

    /** Writes the settings until the server has the latest */
    private async write() {
        const { client, deck, save } = this.options;
        const queryKey = advisorSettingsKey(deck);
        this.writing = true;
        while (this.unwritten !== null) {
            const settings = this.unwritten;
            this.unwritten = null;
            const written = await save(settings).then(
                () => true,
                () => false,
            );
            if (this.unwritten === null && !written) await client.invalidateQueries({ queryKey });
        }
        this.writing = false;
    }

    /**
     * Notes cards the reader takes from the advisor
     *
     * @param cards their oracle ids
     * @param written whether they made it into the deck, which takes them back where not
     *
     * @returns the same answer
     */
    async accept(cards: Array<string>, written: Promise<boolean>): Promise<boolean> {
        const fresh = cards.filter((card) => !this.state.accepted.includes(card));
        if (fresh.length > 0) this.publish([...this.state.accepted, ...fresh]);
        const done = await written;
        if (!done) this.takeBack(fresh);
        return done;
    }

    /**
     * Forgets cards that were taken, so that they are suggested again
     *
     * @param cards their oracle ids
     */
    takeBack(cards: Array<string>) {
        const left = this.state.accepted.filter((card) => !cards.includes(card));
        if (left.length < this.state.accepted.length) this.publish(left);
    }

    /**
     * Whether a question is still to be asked, which it no longer is afterwards
     *
     * @param question the question
     *
     * @returns `true` once
     */
    ask(question: AdvisorQuestion): boolean {
        if (this.asked.has(question)) return false;
        this.asked.add(question);
        return true;
    }

    /**
     * Has a question asked once more
     *
     * @param question the question
     */
    askAgain(question: AdvisorQuestion) {
        this.asked.delete(question);
    }

    /**
     * Tells every listener what is taken now
     *
     * @param accepted the oracle ids
     */
    private publish(accepted: Array<string>) {
        this.state = { accepted };
        for (const listener of [...this.listeners]) listener();
    }
}

/** The advisors of one Workspace: every Tab of a deck gets the same one */
export class AdvisorSessions {
    private readonly sessions = new Map<string, AdvisorSession>();
    private readonly make: (deck: string) => AdvisorSession;

    /**
     * Starts without any deck
     *
     * @param make starts the advisor of a deck
     */
    constructor(make: (deck: string) => AdvisorSession) {
        this.make = make;
    }

    /**
     * The advisor of a deck
     *
     * @param deck the deck's uuid
     *
     * @returns its session, the same for the same deck
     */
    of(deck: string): AdvisorSession {
        const found = this.sessions.get(deck);
        if (found !== undefined) return found;
        const session = this.make(deck);
        this.sessions.set(deck, session);
        return session;
    }
}
