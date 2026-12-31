import type { RouterHistory } from "@tanstack/react-router";
import { lazy, Suspense, useEffect, useSyncExternalStore } from "react";
import { ClassicLayout } from "src/components/classic-layout";
import { forgetTabGames } from "src/utils/goldfish-tab-games";
import { currentSurface, subscribeSurface } from "src/utils/surface";

const WorkspaceGate = lazy(async () => ({
    default: (await import("src/components/workspace/workspace-gate")).WorkspaceGate,
}));

/** The properties for {@link Surface} */
export type SurfaceProps = {
    /** The browser's history, which both surfaces write */
    history: RouterHistory;
};

/**
 * The surface chosen on this device. Choosing the Classic layout ends the test games of the Workspace.
 *
 * @returns the Classic layout, or the Workspace for whoever is logged in
 */
export function Surface({ history }: SurfaceProps) {
    const surface = useSyncExternalStore(subscribeSurface, currentSurface);
    useEffect(
        () =>
            subscribeSurface(() => {
                if (currentSurface() === "classic") forgetTabGames();
            }),
        [],
    );
    if (surface === "classic") return <ClassicLayout history={history} />;
    return (
        <Suspense>
            <WorkspaceGate history={history} />
        </Suspense>
    );
}
