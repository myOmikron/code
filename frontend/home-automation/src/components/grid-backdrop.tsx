import React from "react";
import { Backdrop } from "components-atlantis";

const GridScene = React.lazy(() => import("src/components/grid-scene"));

/**
 * The app's backdrop: the animated neon grid, fixed behind every page
 *
 * Until the scene has loaded the plain {@link Backdrop} stands in; with reduced motion the grid
 * stands still.
 *
 * @returns the backdrop
 */
export function GridBackdrop() {
    const still = React.useMemo(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches, []);

    return (
        <React.Suspense fallback={<Backdrop />}>
            <div aria-hidden={"true"} className={"pointer-events-none fixed inset-0 -z-10"}>
                <GridScene still={still} />
            </div>
        </React.Suspense>
    );
}
