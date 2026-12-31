import { useEffect, useSyncExternalStore } from "react";
import type { CSSProperties } from "react";

/** What a shrinking view has to lose before it is the on-screen keyboard and not a toolbar, in pixels */
const KEYBOARD = 120;

/**
 * The part of the window the on-screen keyboard leaves
 *
 * @returns its top and height as text, which stays the same value while nothing changes; empty without a
 * keyboard, and while the user has zoomed in, which shrinks the view as well
 */
function read(): string {
    const view = window.visualViewport;
    if (view === null || view.scale > 1.01 || window.innerHeight - view.height < KEYBOARD) return "";
    return `${Math.round(view.offsetTop)} ${Math.round(view.height)}`;
}

/**
 * Follows the visible part of the window
 *
 * @param listener called when it changes
 *
 * @returns the way to stop listening
 */
function subscribe(listener: () => void): () => void {
    const view = window.visualViewport;
    view?.addEventListener("resize", listener);
    view?.addEventListener("scroll", listener);
    return () => {
        view?.removeEventListener("resize", listener);
        view?.removeEventListener("scroll", listener);
    };
}

/**
 * Keeps something that fills the window clear of the on-screen keyboard, which phones and tablets lay
 * over the page without telling its layout. The field being typed in stays in sight.
 *
 * @returns the place that is left, `undefined` while no keyboard is open
 */
export function useKeyboardRoom(): CSSProperties | undefined {
    const room = useSyncExternalStore(subscribe, read);
    const open = room !== "";
    useEffect(() => {
        if (!open) return;
        const frame = requestAnimationFrame(() => document.activeElement?.scrollIntoView({ block: "nearest" }));
        return () => cancelAnimationFrame(frame);
    }, [open]);
    if (!open) return undefined;
    const [top, height] = room.split(" ").map(Number);
    return { top, height, bottom: "auto" };
}
