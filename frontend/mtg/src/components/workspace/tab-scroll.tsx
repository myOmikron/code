import { useEffect, useRef } from "react";
import type { ReactNode } from "react";
import clsx from "clsx";
import { useTabId, useWorkspace } from "src/context/workspace-context";

/** A scroll position */
type Position = {
    /** From the top, in pixels */
    top: number;
    /** From the left, in pixels */
    left: number;
};

/** What moves the content by the user's own hand */
const TAKEN_OVER = ["wheel", "touchmove", "pointerdown", "keydown"];

/** The properties for {@link TabScroll} */
export type TabScrollProps = {
    /** Tells the scrolling areas of one Tab apart, where it has several */
    name?: string;
    /** Additional CSS classes */
    className?: string;
    /** What scrolls */
    children: ReactNode;
};

/**
 * A scrolling area of a Tab that keeps its position: while the Tab is hidden, over a reload, and
 * for a duplicate.
 *
 * The content may still be loading when the position comes back, so it is put back whenever the
 * content grows, until it is reached or the user scrolls.
 *
 * @returns the area
 */
export function TabScroll({ name = "main", className, children }: TabScrollProps) {
    const { store } = useWorkspace();
    const id = useTabId();
    const area = useRef<HTMLDivElement>(null);
    const content = useRef<HTMLDivElement>(null);
    const key = `scroll:${name}`;

    useEffect(() => {
        const element = area.current;
        if (element === null || content.current === null) return;
        let pending = store.view(id, key) as Position | undefined;

        const restore = () => {
            if (element.clientHeight === 0) {
                pending = store.view(id, key) as Position | undefined;
                return;
            }
            if (pending === undefined) return;
            element.scrollTo({ ...pending, behavior: "instant" });
            if (Math.abs(element.scrollTop - pending.top) <= 1) pending = undefined;
        };
        const note = () => {
            if (pending !== undefined || element.clientHeight === 0) return;
            store.setView(id, key, { top: element.scrollTop, left: element.scrollLeft }, true);
        };
        const takeOver = () => {
            pending = undefined;
        };

        restore();
        const observer = new ResizeObserver(restore);
        observer.observe(element);
        observer.observe(content.current);
        element.addEventListener("scroll", note, { passive: true });
        for (const event of TAKEN_OVER) element.addEventListener(event, takeOver, { passive: true });
        return () => {
            observer.disconnect();
            element.removeEventListener("scroll", note);
            for (const event of TAKEN_OVER) element.removeEventListener(event, takeOver);
        };
    }, [store, id, key]);

    return (
        <div ref={area} className={clsx("h-full min-h-0 overflow-auto overscroll-contain", className)}>
            <div ref={content}>{children}</div>
        </div>
    );
}
