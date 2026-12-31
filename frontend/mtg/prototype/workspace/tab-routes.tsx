import {
    createMemoryHistory,
    createRootRoute,
    createRoute,
    createRouter,
    Outlet,
    RouterProvider,
} from "@tanstack/react-router";
import { Probe } from "./probe";

// Every Tab has its own router on a memory history, all over this one route tree. Its views use
// useParams, useSearch and Link as on a page, and nothing another Tab does reaches them.
const root = createRootRoute({ component: Outlet });

export type ProbeSearch = { q?: string; card?: number };
const validateSearch = (search: Record<string, unknown>): ProbeSearch => ({
    q: typeof search.q === "string" && search.q !== "" ? search.q : undefined,
    card: Number(search.card) || undefined,
});

export const routeTree = root.addChildren([
    createRoute({ getParentRoute: () => root, path: "/decks/$deck/$view", validateSearch, component: Probe }),
    createRoute({ getParentRoute: () => root, path: "/collections/$collection", validateSearch, component: Probe }),
]);

function createTabRouter(href: string) {
    return createRouter({ routeTree, history: createMemoryHistory({ initialEntries: [href] }) });
}
type TabRouter = ReturnType<typeof createTabRouter>;

const routers = new Map<string, TabRouter>();
type NavigationListener = (id: string, href: string, replace: boolean) => void;
const navigationListeners = new Set<NavigationListener>();

export function onTabNavigation(listener: NavigationListener) {
    navigationListeners.add(listener);
    return () => void navigationListeners.delete(listener);
}

/** The router of a Tab, created on first use and kept for as long as the page lives */
export function tabRouter(id: string, href: string) {
    let router = routers.get(id);
    if (!router) {
        router = createTabRouter(href);
        const { history } = router;
        history.subscribe(({ action }) =>
            navigationListeners.forEach((notify) => notify(id, history.location.href, action.type !== "PUSH")),
        );
        routers.set(id, router);
    }
    return router;
}

/** Where a Tab stands now, for saving the arrangement and for the URL */
export function tabHref(id: string) {
    return routers.get(id)?.history.location.href;
}

/** Forgets every Tab, for loading another arrangement */
export function dropRouters() {
    routers.clear();
}

export function TabRoutes({ id, href }: { id: string; href: string }) {
    return <RouterProvider router={tabRouter(id, href)} context={{}} />;
}
