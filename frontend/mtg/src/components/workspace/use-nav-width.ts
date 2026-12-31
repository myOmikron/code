import { useRef, useState } from "react";
import type { KeyboardEvent, PointerEvent } from "react";
import {
    loadNavWidth,
    NAV_LABELLED,
    NAV_NARROW,
    NAV_WIDEST,
    saveNavWidth,
    settleNavWidth,
    showsLabels,
} from "src/workspace/nav-width";
import { isCramped } from "src/workspace/form-factor";

/** How far one press of an arrow key drags, in pixels */
const KEY_STEP = 24;

/**
 * The width of the navigation bar and what changes it: the handle, dragged or with the arrow keys,
 * and the toggle between the two usual widths, which a double click on the handle does too
 *
 * @returns the width, whether labels fit, the toggle and what to spread onto the handle
 */
export function useNavWidth() {
    const [width, setWidth] = useState(() => loadNavWidth(isCramped()));
    const start = useRef<{ x: number; width: number } | null>(null);

    /**
     * Comes to rest at a width and remembers it
     *
     * @param wanted the width asked for
     */
    function settle(wanted: number) {
        const next = settleNavWidth(wanted);
        setWidth(next);
        saveNavWidth(next);
    }

    /** Changes between the narrow and the labelled width */
    function toggle() {
        settle(showsLabels(width) ? NAV_NARROW : NAV_LABELLED);
    }

    const handle = {
        role: "separator",
        tabIndex: 0,
        "aria-orientation": "vertical" as const,
        "aria-valuemin": NAV_NARROW,
        "aria-valuemax": NAV_WIDEST,
        "aria-valuenow": width,
        onPointerDown: (event: PointerEvent<HTMLElement>) => {
            event.currentTarget.setPointerCapture(event.pointerId);
            start.current = { x: event.clientX, width };
        },
        onPointerMove: (event: PointerEvent<HTMLElement>) => {
            if (start.current === null) return;
            const wanted = start.current.width + event.clientX - start.current.x;
            setWidth(Math.max(NAV_NARROW, Math.min(wanted, NAV_WIDEST)));
        },
        onPointerUp: () => {
            if (start.current !== null && start.current.width !== width) settle(width);
            start.current = null;
        },
        onPointerCancel: () => {
            if (start.current !== null) setWidth(start.current.width);
            start.current = null;
        },
        onDoubleClick: toggle,
        onKeyDown: (event: KeyboardEvent) => {
            if (event.key === "ArrowRight") settle(showsLabels(width) ? width + KEY_STEP : NAV_LABELLED);
            else if (event.key === "ArrowLeft") settle(width - KEY_STEP);
        },
    };
    return { width, labelled: showsLabels(width), toggle, handle };
}
