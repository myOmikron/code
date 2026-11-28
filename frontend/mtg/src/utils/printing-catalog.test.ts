import { beforeEach, describe, expect, it, vi } from "vitest";
import { Api } from "src/api/api";
import type { PrintingLookupRequest, ResolvedPrintingResponse } from "src/api/generated";
import { resolveLookups } from "src/utils/printing-catalog";

vi.mock("src/api/api", () => ({ Api: { printings: { resolve: vi.fn(), resolveQuietly: vi.fn() } } }));

beforeEach(() => {
    vi.mocked(Api.printings.resolve).mockReset();
    vi.mocked(Api.printings.resolve).mockImplementation(async (lookups: Array<PrintingLookupRequest>) => ({
        printings: lookups.map(
            (lookup, index) =>
                ({ lookup: index, id: lookup.foil === true ? "foil" : "plain" }) as ResolvedPrintingResponse,
        ),
        unmatched: [],
    }));
});

describe("resolveLookups", () => {
    it("asks once for a card named on several lines", async () => {
        const printings = await resolveLookups([{ name: "Sol Ring" }, { name: "Sol Ring" }]);

        expect(vi.mocked(Api.printings.resolve).mock.calls[0]?.[0]).toEqual([{ name: "Sol Ring" }]);
        expect(printings.map((printing) => printing?.id)).toEqual(["plain", "plain"]);
    });

    it("asks for a foil row apart from a plain row of the same card", async () => {
        const printings = await resolveLookups([{ name: "Sol Ring", foil: true }, { name: "Sol Ring" }]);

        expect(printings.map((printing) => printing?.id)).toEqual(["foil", "plain"]);
    });
});
