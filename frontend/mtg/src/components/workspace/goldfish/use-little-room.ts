import { useLayoutEffect, useState } from "react";
import type { RefObject } from "react";

/** Below this width a table is drawn small, in pixels */
const WIDTH = 640;

/** Below this height a table is drawn small, in pixels */
const HEIGHT = 420;

/**
 * Whether an area is too small for a full-size table. Keeps its answer while the area is hidden.
 *
 * @param area the area
 *
 * @returns whether to draw small
 */
export function useLittleRoom(area: RefObject<HTMLElement | null>): boolean {
    const [little, setLittle] = useState(false);
    useLayoutEffect(() => {
        const element = area.current;
        if (element === null) return;
        const measure = () => {
            const { clientWidth, clientHeight } = element;
            if (clientWidth > 0) setLittle(clientWidth < WIDTH || clientHeight < HEIGHT);
        };
        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(element);
        return () => observer.disconnect();
    }, [area]);
    return little;
}
