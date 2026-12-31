import { RouterProvider } from "@tanstack/react-router";
import { lazy, Suspense, useSyncExternalStore } from "react";
import type { AppRouter } from "src/router";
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
 * The surface chosen on this device
 *
 * @returns the Classic layout, or the Workspace for whoever is logged in
 */
export function Surface({ router }: SurfaceProps) {
    const surface = useSyncExternalStore(subscribeSurface, currentSurface);
    if (surface === "classic") return <RouterProvider router={router} />;
    return (
        <Suspense>
            <WorkspaceGate router={router} />
        </Suspense>
    );
}
