import { useEffect, useState } from "react";
import type { RefObject } from "react";

/**
 * Whether any of an element can be seen right now, in the window as in every area it scrolls in
 *
 * @param element the element
 *
 * @returns whether it can, `false` until that was looked at once
 */
export function useInView(element: RefObject<HTMLElement | null>): boolean {
    const [inView, setInView] = useState(false);
    useEffect(() => {
        if (element.current === null) return;
        const observer = new IntersectionObserver((seen) => setInView(seen.at(-1)?.isIntersecting === true));
        observer.observe(element.current);
        return () => observer.disconnect();
    }, [element]);
    return inView;
}
