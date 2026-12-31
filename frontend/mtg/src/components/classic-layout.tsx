import { RouterProvider } from "@tanstack/react-router";
import type { RouterHistory } from "@tanstack/react-router";
import { useState } from "react";
import { createAppRouter } from "src/router";

/** The properties for {@link ClassicLayout} */
export type ClassicLayoutProps = {
    /** The history its pages work on */
    history: RouterHistory;
};

/**
 * The Classic layout on the current URL.
 *
 * Each time it opens it starts a router of its own: one used again would first render the page
 * of the last time, live scanner included, and hold on to an error that page ended in.
 *
 * @returns the page
 */
export function ClassicLayout({ history }: ClassicLayoutProps) {
    const [router] = useState(() => createAppRouter(history));
    return <RouterProvider router={router} />;
}
