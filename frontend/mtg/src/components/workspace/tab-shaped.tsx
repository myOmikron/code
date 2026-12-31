import { createContext, useContext, useLayoutEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { useWorkspace } from "src/context/workspace-context";
import { tabShapeOf } from "src/workspace/tab-shape";
import type { TabShape } from "src/workspace/tab-shape";

const TabShapeContext = createContext<TabShape | null>(null);

/** @returns the shape of the Tab around the component, which has to lie in a {@link TabShaped} */
export function useTabShape(): TabShape {
    const shape = useContext(TabShapeContext);
    if (shape === null) throw new Error("useTabShape must be used inside a TabShaped");
    return shape;
}

/** The properties for {@link TabShaped} */
export type TabShapedProps = {
    /** What takes the shape, by {@link useTabShape} */
    children: ReactNode;
};

/**
 * Fills a Tab and tells everything inside which shape it takes, as soon as the Tab is moved or
 * resized. A hidden Tab keeps the shape it had, and shows nothing until it was seen once.
 *
 * @returns the area
 */
export function TabShaped({ children }: TabShapedProps) {
    const { phone } = useWorkspace().store;
    const area = useRef<HTMLDivElement>(null);
    const [shape, setShape] = useState<TabShape | null>(null);

    useLayoutEffect(() => {
        const element = area.current;
        if (element === null) return;
        const measure = () => {
            const { offsetWidth: width, offsetHeight: height } = element;
            if (width > 0 && height > 0) setShape(tabShapeOf({ width, height, phone }));
        };
        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(element);
        return () => observer.disconnect();
    }, [phone]);

    return (
        <div ref={area} data-shape={shape ?? undefined} className={"h-full min-h-0"}>
            {shape !== null && <TabShapeContext.Provider value={shape}>{children}</TabShapeContext.Provider>}
        </div>
    );
}
