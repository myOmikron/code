import { createRouter } from "@tanstack/react-router";
import type { RouterHistory } from "@tanstack/react-router";
import { Skeleton } from "components";
import { RouteNotFound } from "src/components/route-not-found";
import { routeTree } from "./routeTree.gen";

/**
 * Creates the router of the Classic pages
 *
 * It restores scroll positions, because the router treats every reload of a page's data as a
 * navigation and would go to the top after a deck edit.
 *
 * @param history the history it works on
 *
 * @returns the router
 */
export function createAppRouter(history: RouterHistory) {
    return createRouter({
        routeTree,
        history,
        defaultPreload: "intent",
        defaultPreloadStaleTime: 30_000,
        defaultPendingMs: 250,
        defaultPendingMinMs: 300,
        defaultPendingComponent: RoutePending,
        defaultNotFoundComponent: RouteNotFound,
        scrollRestoration: true,
    });
}

/** The router of the Classic pages */
export type AppRouter = ReturnType<typeof createAppRouter>;

/**
 * What a tab shows while its data is still on the way
 *
 * Deliberately shapeless: every page behind it has a different layout, and a
 * skeleton that promises one of them is wrong on the other pages. Three bars
 * say "something is coming" and nothing more.
 *
 * @returns the placeholder
 */
export function RoutePending() {
    return (
        <div className={"flex w-full flex-col gap-3 p-4 sm:p-6"} aria-busy={"true"}>
            <Skeleton variant={"text"} width={"40%"} />
            <Skeleton variant={"card"} />
            <Skeleton variant={"card"} />
        </div>
    );
}

declare module "@tanstack/react-router" {
    // eslint-disable-next-line
    interface Register {
        router: AppRouter;
    }
}
