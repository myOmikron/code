import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Api } from "src/api/api";
import { DefaultPrintingOrder } from "src/api/generated";
import { useAccount } from "src/context/account";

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
 * The logged-in Account's Default printing order, read once per session
 *
 * `save` writes the cache first, so the card search follows the change at
 * once, then stores it; on failure the cache is read again from the server.
 *
 * @returns the order, whether it is the server's answer, and a way to change it
 */
export function useDefaultPrintingOrder(): DefaultPrintingOrderQuery {
    const { account } = useAccount();
    const queryClient = useQueryClient();
    const queryKey = ["default-printing-order", account?.uuid ?? null];

    const query = useQuery({
        queryKey,
        queryFn: async () => (await Api.accounts.defaultPrintingOrder.get()).order,
        enabled: account !== null,
        gcTime: Infinity,
    });

    /**
     * Changes the Default printing order, optimistically
     *
     * @param next the order to store
     */
    function save(next: DefaultPrintingOrder): void {
        queryClient.setQueryData<DefaultPrintingOrder>(queryKey, next);
        Api.accounts.defaultPrintingOrder.set(next).catch(() => {
            void queryClient.invalidateQueries({ queryKey });
        });
    }

    return {
        order: query.data ?? DefaultPrintingOrder.CheapestFirst,
        ready: query.status === "success",
        save,
    };
}
