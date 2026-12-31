import { createRouter } from "@tanstack/react-router";
import type { RouterHistory } from "@tanstack/react-router";
import { Skeleton } from "components";
import { RouteNotFound } from "src/components/route-not-found";
import { routeTree } from "./routeTree.gen";

/**
 * Creates the router of the Classic pages
 *
 * @param history the history it works on
 *
 * @returns the router
 */
export function createAppRouter(history: RouterHistory) {
    return createRouter({
        routeTree,
        history,
        // Hovering (or touching) a link runs the target's loader and pulls its code
        // chunk, so the click lands on data that is already there.
        defaultPreload: "intent",
        // How long a preloaded loader result counts as fresh. Zero would make the
        // loader run again on the actual navigation and undo the whole point; 30s
        // is long enough to cover hover-then-click and short enough that a stale
        // list is not what you land on.
        defaultPreloadStaleTime: 30_000,
        // A tab whose data has never been read waits on the round trip before it
        // renders, and until it does the old tab stays on screen — which reads as a
        // tap that did nothing. This puts a placeholder up instead, but only once
        // the wait is long enough to notice: below that, showing and removing a
        // skeleton is itself the flicker.
        defaultPendingMs: 250,
        defaultPendingMinMs: 300,
        defaultPendingComponent: RoutePending,
        defaultNotFoundComponent: RouteNotFound,
        // Scroll positions are remembered per location, and not only for the back
        // button: since 1.170.45 the router reports a render after every load, a
        // `router.invalidate()` after a deck edit included, and its scroll handler
        // treats a render with no remembered position as a fresh navigation and
        // goes to the top. With restoration on, the position is noted before the
        // load and put back after it, so marking a card as a proxy leaves the
        // deck where it was.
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

// Register the router instance for type safety
declare module "@tanstack/react-router" {
    // eslint-disable-next-line
    interface Register {
        router: AppRouter;
    }
}
