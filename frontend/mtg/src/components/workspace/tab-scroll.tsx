import { useEffect, useLayoutEffect, useRef } from "react";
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

/** How far a wheel that counts in lines moves the content by each, in pixels */
const WHEEL_LINE = 40;

/**
 * Whether something between the pointer and a scrolling area scrolls up and down by itself
 *
 * @param target what the pointer is over
 * @param area the scrolling area
 *
 * @returns whether the wheel belongs to it
 */
function scrollsWithin(target: EventTarget | null, area: HTMLElement): boolean {
    let element = target instanceof Element ? target : null;
    while (element !== null && element !== area) {
        if (element.scrollHeight > element.clientHeight && getComputedStyle(element).overflowY === "auto") return true;
        element = element.parentElement;
    }
    return false;
}

/** What a {@link TabScroll} moves into view in place of the position it kept, a new object each time */
export type ScrollGoal = {
    /** The CSS selector that finds it, also once it is there only later */
    selector: string;
};

/** The properties for {@link TabScroll} */
export type TabScrollProps = {
    /** Tells the scrolling areas of one Tab apart, where it has several */
    name?: string;
    /** Additional CSS classes */
    className?: string;
    /** Whether the content is one row that fills the height, which the mouse wheel then moves along */
    sideways?: boolean;
    /** What to keep at the top while the content around it loads, `null` or left out for nothing */
    goal?: ScrollGoal | null;
    /** Called when the user scrolls away from the goal by hand */
    onGoalLeft?: () => void;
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
export function TabScroll({
    name = "main",
    className,
    sideways = false,
    goal = null,
    onGoalLeft,
    children,
}: TabScrollProps) {
    const { store } = useWorkspace();
    const id = useTabId();
    const area = useRef<HTMLDivElement>(null);
    const content = useRef<HTMLDivElement>(null);
    const key = `scroll:${name}`;
    const aim = useRef({ goal, onGoalLeft });
    const settle = useRef<() => void>(undefined);

    useLayoutEffect(() => {
        aim.current = { goal, onGoalLeft };
    });

    useEffect(() => {
        const element = area.current;
        if (element === null || content.current === null) return;
        let pending = store.view(id, key) as Position | undefined;

        const restore = () => {
            if (element.clientHeight === 0) {
                pending = store.view(id, key) as Position | undefined;
                return;
            }
            if (aim.current.goal !== null) {
                const wanted = element.querySelector(aim.current.goal.selector);
                if (wanted === null) return;
                pending = undefined;
                element.scrollTop += wanted.getBoundingClientRect().top - element.getBoundingClientRect().top;
                return;
            }
            if (pending === undefined) return;
            element.scrollTo({ ...pending, behavior: "instant" });
            const { top, left } = pending;
            if (Math.abs(element.scrollTop - top) <= 1 && Math.abs(element.scrollLeft - left) <= 1) pending = undefined;
        };
        const note = () => {
            if (pending !== undefined || element.clientHeight === 0) return;
            store.setView(id, key, { top: element.scrollTop, left: element.scrollLeft }, true);
        };
        const takeOver = () => {
            pending = undefined;
            const { goal: left, onGoalLeft: tell } = aim.current;
            if (left === null) return;
            aim.current = { goal: null, onGoalLeft: tell };
            tell?.();
        };

        settle.current = restore;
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

    useEffect(() => {
        if (goal !== null) settle.current?.();
    }, [goal]);

    useEffect(() => {
        const element = area.current;
        if (element === null || !sideways) return;
        const turn = (event: WheelEvent) => {
            if (event.ctrlKey || event.shiftKey || Math.abs(event.deltaX) >= Math.abs(event.deltaY)) return;
            if (scrollsWithin(event.target, element)) return;
            const step = event.deltaMode === WheelEvent.DOM_DELTA_PIXEL ? 1 : WHEEL_LINE;
            element.scrollLeft += event.deltaY * step;
        };
        element.addEventListener("wheel", turn, { passive: true });
        return () => element.removeEventListener("wheel", turn);
    }, [sideways]);

    return (
        <div ref={area} className={clsx("h-full min-h-0 overflow-auto overscroll-contain", className)}>
            <div ref={content} className={clsx(sideways && "h-full w-max min-w-full")}>
                {children}
            </div>
        </div>
    );
}
