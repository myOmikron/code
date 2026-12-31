import { RouterProvider } from "@tanstack/react-router";
import { lazy, Suspense, useEffect, useSyncExternalStore } from "react";
import type { AppRouter } from "src/router";
import { forgetTabGames } from "src/utils/goldfish-tab-games";
import { currentSurface, subscribeSurface } from "src/utils/surface";

const WorkspaceGate = lazy(async () => ({
    default: (await import("src/components/workspace/workspace-gate")).WorkspaceGate,
}));

/** The properties for {@link Surface} */
export type SurfaceProps = {
    /** The router of the Classic pages */
    router: AppRouter;
};

/**
 * The surface chosen on this device. Choosing the Classic layout ends the test games of the Workspace.
 *
 * @returns the Classic layout, or the Workspace for whoever is logged in
 */
export function Surface({ router }: SurfaceProps) {
    const surface = useSyncExternalStore(subscribeSurface, currentSurface);
    useEffect(
        () =>
            subscribeSurface(() => {
                if (currentSurface() === "classic") forgetTabGames();
            }),
        [],
    );
    if (surface === "classic") return <RouterProvider router={router} />;
    return (
        <Suspense>
            <WorkspaceGate router={router} />
        </Suspense>
    );
}
