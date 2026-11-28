import { QueryClient, queryOptions, useQuery, useQueryClient } from "@tanstack/react-query";
import { Api } from "src/api/api";
import { DefaultPrintingOrder } from "src/api/generated";
import { useAccount } from "src/context/account";
import { SUGGESTION_CARDS } from "src/utils/use-suggestion-cards";

/**
 * What the reader's Default printing order query knows right now
 */
export type DefaultPrintingOrderQuery = {
    /** What the server holds, or Cheapest first while the answer is out or nobody is logged in */
    order: DefaultPrintingOrder;
    /** Whether `order` is the server's real answer */
    ready: boolean;
    /** Changes it, optimistically */
    save: (next: DefaultPrintingOrder) => void;
};

/**
 * The query of an Account's Default printing order, read once per session
 *
 * @param account the logged-in Account's uuid, `null` for nobody
 *
 * @returns the query's options
 */
export function defaultPrintingOrderQuery(account: string | null) {
    return queryOptions({
        queryKey: ["default-printing-order", account],
        queryFn: async () => (await Api.accounts.defaultPrintingOrder.get()).order,
        enabled: account !== null,
        staleTime: Infinity,
        gcTime: Infinity,
    });
}

/**
 * Changes an Account's Default printing order, optimistically
 *
 * The cache is written first, so the card search follows the change at once.
 * Once the order is stored, the suggestion cards are resolved again, since the
 * service picked their printings by the old one. On failure the order is read
 * again from the server.
 *
 * @param queryClient the app's query client
 * @param account the logged-in Account's uuid
 * @param next the order to store
 */
export async function saveDefaultPrintingOrder(
    queryClient: QueryClient,
    account: string | null,
    next: DefaultPrintingOrder,
): Promise<void> {
    const { queryKey } = defaultPrintingOrderQuery(account);
    queryClient.setQueryData(queryKey, next);
    try {
        await Api.accounts.defaultPrintingOrder.set(next);
    } catch {
        await queryClient.invalidateQueries({ queryKey });
        return;
    }
    await queryClient.invalidateQueries({ queryKey: [SUGGESTION_CARDS] });
}

/**
 * The logged-in Account's Default printing order, read once per session
 *
 * @returns the order, whether it is the server's answer, and a way to change it
 */
export function useDefaultPrintingOrder(): DefaultPrintingOrderQuery {
    const { account } = useAccount();
    const queryClient = useQueryClient();
    const uuid = account?.uuid ?? null;
    const query = useQuery(defaultPrintingOrderQuery(uuid));

    return {
        order: query.data ?? DefaultPrintingOrder.CheapestFirst,
        ready: query.status === "success",
        save: (next) => void saveDefaultPrintingOrder(queryClient, uuid, next),
    };
}
