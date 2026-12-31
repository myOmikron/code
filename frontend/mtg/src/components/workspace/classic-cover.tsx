import { RouterProvider } from "@tanstack/react-router";
import type { RouterHistory } from "@tanstack/react-router";
import { useState } from "react";
import { ClassicReturn } from "src/components/workspace/classic-return";
import { createAppRouter } from "src/router";

/** The properties for {@link ClassicCover} */
export type ClassicCoverProps = {
    /** The history the Classic pages over the Workspace work on */
    history: RouterHistory;
    /** Whether the session ran out, which leaves no way back before logging in */
    suspended: boolean;
};

/**
 * A Classic page over the Workspace, which stays as it is underneath.
 *
 * Each time it opens it starts a router of its own: one used again would first render the page
 * of the last time, live scanner included, and hold on to an error that page ended in.
 *
 * @returns the page
 */
export function ClassicCover({ history, suspended }: ClassicCoverProps) {
    const [router] = useState(() => createAppRouter(history));

    return (
        <>
            {!suspended && <ClassicReturn />}
            <RouterProvider router={router} />
        </>
    );
}
