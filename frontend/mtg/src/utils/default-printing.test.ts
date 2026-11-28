import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { preferOf } from "src/utils/default-printing";
import { preferring, searchPrintingPage } from "src/utils/scryfall";

afterEach(() => vi.unstubAllGlobals());

/** The fetch the search goes out through, answering an empty page */
let fetch: ReturnType<typeof vi.fn>;

beforeEach(() => {
    fetch = vi.fn(async (_input: RequestInfo | URL) => new Response(JSON.stringify({ data: [] }), { status: 200 }));
    vi.stubGlobal("fetch", fetch);
});

/**
 * Searches the way the Add cards dialog does and answers the query Scryfall got
 *
 * @param typed what was typed into the search field
 * @param order the reader's Default printing order
 *
 * @returns the `q` parameter of the request
 */
async function asked(typed: string, order: "CheapestFirst" | "NewestFirst"): Promise<string | null> {
    await searchPrintingPage(preferring(typed, preferOf(order)), undefined, "cards");
    return new URL(String(fetch.mock.calls[0]?.[0])).searchParams.get("q");
}

describe("the Add cards search under a Default printing order", () => {
    it("shows each card's cheapest printing under Cheapest first", async () => {
        expect(await asked("lightning bolt", "CheapestFirst")).toBe("lightning bolt prefer:eur-low");
    });

    it("shows each card's newest printing under Newest first", async () => {
        expect(await asked("lightning bolt", "NewestFirst")).toBe("lightning bolt prefer:newest");
    });

    it("lets a typed prefer win over the setting", async () => {
        expect(await asked("lightning bolt prefer:oldest", "CheapestFirst")).toBe("lightning bolt prefer:oldest");
    });
});
