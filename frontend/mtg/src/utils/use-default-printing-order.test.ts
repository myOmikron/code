import { QueryClient } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Api } from "src/api/api";
import { defaultPrintingOrderQuery, saveDefaultPrintingOrder } from "src/utils/use-default-printing-order";
import { suggestionCardsKey } from "src/utils/use-suggestion-cards";

vi.mock("src/api/api", () => ({
    Api: { accounts: { defaultPrintingOrder: { get: vi.fn(), set: vi.fn() } } },
}));

beforeEach(() => {
    vi.mocked(Api.accounts.defaultPrintingOrder.get).mockReset();
    vi.mocked(Api.accounts.defaultPrintingOrder.get).mockResolvedValue({ order: "NewestFirst" });
    vi.mocked(Api.accounts.defaultPrintingOrder.set).mockReset();
});

describe("defaultPrintingOrderQuery", () => {
    it("reads the setting once per session", async () => {
        const client = new QueryClient();

        await client.fetchQuery(defaultPrintingOrderQuery("account"));
        const order = await client.fetchQuery(defaultPrintingOrderQuery("account"));

        expect(order).toBe("NewestFirst");
        expect(Api.accounts.defaultPrintingOrder.get).toHaveBeenCalledTimes(1);
    });
});

describe("saveDefaultPrintingOrder", () => {
    it("resolves the suggestion cards again once the changed order is stored", async () => {
        const client = new QueryClient();
        let stored = () => {};
        vi.mocked(Api.accounts.defaultPrintingOrder.set).mockReturnValue(
            new Promise((resolve) => (stored = () => resolve(undefined))),
        );
        client.setQueryData(suggestionCardsKey(["Sol Ring"]), new Map());

        const saving = saveDefaultPrintingOrder(client, "account", "NewestFirst");
        const beforeStored = client.getQueryState(suggestionCardsKey(["Sol Ring"]))?.isInvalidated;
        stored();
        await saving;

        expect(beforeStored).toBe(false);
        expect(client.getQueryState(suggestionCardsKey(["Sol Ring"]))?.isInvalidated).toBe(true);
    });

    it("shows the changed order at once", async () => {
        const client = new QueryClient();
        vi.mocked(Api.accounts.defaultPrintingOrder.set).mockResolvedValue(undefined);

        const saving = saveDefaultPrintingOrder(client, "account", "NewestFirst");

        expect(client.getQueryData(defaultPrintingOrderQuery("account").queryKey)).toBe("NewestFirst");
        await saving;
    });
});
