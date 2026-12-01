import React from "react";
import { Outlet as RouterOutlet } from "@tanstack/react-router";
import { Ring } from "./ring.tsx";

/**
 * The properties for {@link Outlet}
 */
export type OutletProps = {
    /** Read out while the child route loads, `Loading` in the app's language */
    label?: string;
};

/**
 * TanStack Router's `Outlet` inside a `Suspense` boundary, for layout routes such as a page with tabs
 *
 * While the child route loads, a spinning gate ring stands in its place.
 */
export function Outlet(props: OutletProps) {
    return (
        <React.Suspense
            fallback={
                <div role={"status"} aria-label={props.label} className={"flex justify-center py-12"}>
                    <Ring spinning={true} className={"size-12"} />
                </div>
            }
        >
            <RouterOutlet />
        </React.Suspense>
    );
}
