import { useLayoutEffect, useState } from "react";
import type { RefObject } from "react";

/**
 * How many rows fit below each other in an area whose height does not depend on them, so that what
 * is left goes into further columns. Keeps its answer while the area is hidden.
 *
 * @param area the area
 * @param rowHeight the height of a row with the gap below it, in pixels
 * @param above the height of what stands above the rows, in pixels
 *
 * @returns the number of rows, at least one
 */
export function useFittingRows(area: RefObject<HTMLElement | null>, rowHeight: number, above = 0): number {
    const [rows, setRows] = useState(1);
    useLayoutEffect(() => {
        const element = area.current;
        if (element === null) return;
        const measure = () => {
            const { clientHeight } = element;
            if (clientHeight > 0) setRows(Math.max(1, Math.floor((clientHeight - above) / rowHeight)));
        };
        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(element);
        return () => observer.disconnect();
    }, [area, rowHeight, above]);
    return rows;
}
