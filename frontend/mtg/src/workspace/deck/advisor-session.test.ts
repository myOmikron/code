import { QueryClient, QueryObserver } from "@tanstack/react-query";
import { describe, expect, it, vi } from "vitest";
import { DEFAULT_ADVISOR_SETTINGS } from "src/utils/advisor-settings";
import type { AdvisorSettings } from "src/utils/advisor-settings";
import { AdvisorSession, advisorSettingsKey } from "src/workspace/deck/advisor-session";

const card = (name: string) => ({ oracle_id: name, name });
const ignoring = (name: string) => (settings: AdvisorSettings) => ({
    ...settings,
    ignored: [...settings.ignored, card(name)],
});

/**
 * A deck's session over a server that keeps what is saved, and can hold its answers back or refuse them
 *
 * @returns the session and the server
 */
function setUp() {
    const client = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity } } });
    const server = {
        settings: DEFAULT_ADVISOR_SETTINGS,
        saves: [] as Array<AdvisorSettings>,
        answers: [] as Array<{ let: () => void; refuse: () => void }>,
    };
    const session = new AdvisorSession({
        deck: "d1",
        client,
        save: (settings) =>
            new Promise<void>((resolve, reject) => {
                server.saves.push(settings);
                server.answers.push({
                    let: () => {
                        server.settings = settings;
                        resolve();
                    },
                    refuse: () => reject(new Error("refused")),
                });
            }),
    });
    const key = advisorSettingsKey("d1");
    const shown = () => client.getQueryData<AdvisorSettings>(key)?.ignored.map((one) => one.name);
    const read = async () => {
        new QueryObserver(client, { queryKey: key, queryFn: async () => server.settings }).subscribe(() => undefined);
        await vi.waitFor(() => expect(shown()).toEqual([]));
    };
    return { session, server, shown, read };
}

describe("the advisor's settings of a deck", () => {
    it("change at once and one on top of the other", async () => {
        const { session, server, shown, read } = setUp();
        await read();
        session.change(ignoring("Opt"));
        session.change(ignoring("Consider"));
        expect(shown()).toEqual(["Opt", "Consider"]);

        server.answers[0].let();
        await vi.waitFor(() => expect(server.saves).toHaveLength(2));
        server.answers[1].let();
        await vi.waitFor(() => expect(server.settings.ignored.map((one) => one.name)).toEqual(["Opt", "Consider"]));
        expect(shown()).toEqual(["Opt", "Consider"]);
    });

    it("write only the latest of several changes made while one is on its way", async () => {
        const { session, server, read } = setUp();
        await read();
        for (const name of ["Opt", "Consider", "Ponder", "Preordain"]) session.change(ignoring(name));
        server.answers[0].let();
        await vi.waitFor(() => expect(server.saves).toHaveLength(2));
        server.answers[1].let();
        await vi.waitFor(() => expect(server.settings.ignored).toHaveLength(4));
        expect(server.saves).toHaveLength(2);
    });

    it("go back to what the server holds when it refuses them", async () => {
        const { session, server, shown, read } = setUp();
        await read();
        session.change(ignoring("Opt"));
        server.answers[0].refuse();
        await vi.waitFor(() => expect(shown()).toEqual([]));
    });

    it("list the cards the advisor leaves alone, each once, and only with their name", async () => {
        const { session, server, shown, read } = setUp();
        await read();
        const opt = { ...card("Opt"), type_line: "Instant" };
        expect(session.addTo("ignored", [opt, card("Ponder")])).toBe(true);
        expect(session.addTo("ignored", [opt])).toBe(false);
        expect(session.addTo("kept", [opt])).toBe(true);
        expect(server.saves).toHaveLength(1);
        expect(server.saves[0].ignored).toEqual([card("Opt"), card("Ponder")]);

        session.removeFrom("ignored", [{ oracle_id: "Opt" }]);
        expect(shown()).toEqual(["Ponder"]);
        session.removeFrom("ignored", [{ oracle_id: "Opt" }]);
        expect(shown()).toEqual(["Ponder"]);
    });

    it("cannot be changed before they were read", () => {
        const { session, server, shown } = setUp();
        session.change(ignoring("Opt"));
        expect(server.saves).toEqual([]);
        expect(shown()).toBeUndefined();
    });
});

describe("what the reader took from the advisor", () => {
    const opt = { card: "Opt", before: 0 };
    const consider = { card: "Consider", before: 0 };

    it("is known to every Tab at once, until the server refuses it or it is taken back", async () => {
        const { session } = setUp();
        const heard = vi.fn();
        session.subscribe(heard);
        void session.accept([opt], Promise.resolve(true));
        expect(session.getState().taken).toEqual([opt]);
        expect(heard).toHaveBeenCalledTimes(1);

        const refused = session.accept([consider], Promise.resolve(false));
        expect(session.getState().taken).toEqual([opt, consider]);
        expect(await refused).toBe(false);
        expect(session.getState().taken).toEqual([opt]);

        session.takeBack(["Opt"]);
        expect(session.getState().taken).toEqual([]);
    });

    it("stays the same object while nothing changes", () => {
        const { session } = setUp();
        void session.accept([opt], Promise.resolve(true));
        const before = session.getState();
        void session.accept([opt], Promise.resolve(true));
        session.takeBack(["Consider"]);
        expect(session.getState()).toBe(before);
    });
});

describe("the questions the advisor asks by itself", () => {
    it("are asked once for all Tabs, and again where that is wanted", () => {
        const { session } = setUp();
        expect(session.ask("setup")).toBe(true);
        expect(session.ask("setup")).toBe(false);
        expect(session.ask("debrief")).toBe(true);
        session.askAgain("setup");
        expect(session.ask("setup")).toBe(true);
    });
});
