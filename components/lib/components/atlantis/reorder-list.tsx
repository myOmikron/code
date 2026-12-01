import React from "react";
import clsx from "clsx";
import { Bars2Icon } from "@heroicons/react/20/solid";
import { Cut } from "./cut.tsx";
import { FOCUS } from "./shape.ts";

/** Duration of the slide of the items making room, in ms */
const SLIDE_MS = 150;

/**
 * What a {@link ReorderList} shares with its {@link ReorderItem}s
 */
type ReorderContext = {
    /** The axis items are dragged along */
    axis: "x" | "y";
    /** The list's latest `values` and `onReorder` */
    latest: React.RefObject<{
        /** See {@link ReorderListProps.values} */
        values: unknown[];
        /** See {@link ReorderListProps.onReorder} */
        onReorder: (values: never[]) => void;
    }>;
    /** The element of the item showing each value */
    elements: React.RefObject<Map<unknown, HTMLElement>>;
    /** Where each item began at the last render, to slide it from there */
    positions: React.RefObject<Map<unknown, number>>;
    /** The value currently dragged, its item does not slide */
    dragged: React.RefObject<unknown>;
    /** How far the dragged item is moved from its place, in px */
    offset: React.RefObject<number>;
};

/**
 * Moves the item showing `value` one place towards the start or the end
 *
 * @param context The list
 * @param value The item's value
 * @param step `-1` towards the start, `1` towards the end
 */
function move(context: ReorderContext, value: unknown, step: -1 | 1) {
    const current = context.latest.current.values;
    const from = current.indexOf(value);
    const to = from + step;
    if (from < 0 || to < 0 || to >= current.length) return;
    const next = [...current];
    next.splice(from, 1);
    next.splice(to, 0, value);
    for (const [item, element] of context.elements.current) {
        context.positions.current.set(item, context.axis === "y" ? element.offsetTop : element.offsetLeft);
    }
    context.latest.current.onReorder(next as never[]);
}

/**
 * The elements of the items before and after the one showing `value`
 *
 * @param context The list
 * @param value The item's value
 * @returns The previous and the next element, `undefined` at the ends
 */
function neighbours(context: ReorderContext, value: unknown): [HTMLElement | undefined, HTMLElement | undefined] {
    const current = context.latest.current.values;
    const index = current.indexOf(value);
    const elements = context.elements.current;
    return [
        index > 0 ? elements.get(current[index - 1]) : undefined,
        index + 1 < current.length ? elements.get(current[index + 1]) : undefined,
    ];
}

const Context = React.createContext<ReorderContext | null>(null);

/**
 * The `transform` that moves an element along the axis
 *
 * @param axis The axis to move along
 * @param px The distance, in px
 * @returns The value for `style.transform`
 */
function translate(axis: "x" | "y", px: number) {
    return axis === "y" ? `translateY(${px}px)` : `translateX(${px}px)`;
}

/**
 * Where a pointer is along the axis
 *
 * @param axis The axis
 * @param event The pointer event
 * @returns The pointer's coordinate on the axis, in px from the viewport
 */
function along(axis: "x" | "y", event: React.PointerEvent) {
    return axis === "y" ? event.clientY : event.clientX;
}

/**
 * Where an element begins along the axis, moved as it is
 *
 * @param axis The axis
 * @param node The element
 * @returns Its top or left edge, in px from the viewport
 */
function edge(axis: "x" | "y", node: HTMLElement) {
    const rect = node.getBoundingClientRect();
    return axis === "y" ? rect.top : rect.left;
}

/**
 * The middle of an element's place along the axis, past which a dragged item takes it
 *
 * Measured without the element's `transform`, so an item still sliding does not swap back.
 *
 * @param axis The axis
 * @param node The element
 * @returns Its centre on the axis, in px from the viewport
 */
function middle(axis: "x" | "y", node: HTMLElement) {
    const list = node.offsetParent?.getBoundingClientRect();
    if (axis === "y") return (list?.top ?? 0) + node.offsetTop + node.offsetHeight / 2;
    return (list?.left ?? 0) + node.offsetLeft + node.offsetWidth / 2;
}

/**
 * The properties for {@link ReorderList}
 */
export type ReorderListProps<T> = {
    /** The axis to reorder along, `y` by default */
    axis?: "x" | "y";
    /** The values in their current order, each shown by one {@link ReorderItem} */
    values: T[];
    /**
     * Called with the new order while an item is dragged or moved by the keyboard
     *
     * @param values The reordered values
     */
    onReorder: (values: T[]) => void;
    /** The {@link ReorderItem}s, in the order of `values` */
    children?: React.ReactNode;
    /** Additional classes */
    className?: string;
};

/**
 * A list whose items are sorted by dragging their grip, on a phone as with a mouse
 *
 * Only the grip starts a drag, the rest of an item scrolls the page as usual. The grip is a button:
 * the arrow keys move its item one place.
 */
export function ReorderList<T>(props: ReorderListProps<T>) {
    const { axis = "y", values, onReorder, className, children } = props;

    const latest = React.useRef<ReorderContext["latest"]["current"]>({ values, onReorder });
    React.useLayoutEffect(() => {
        latest.current = { values, onReorder: onReorder as (values: never[]) => void };
    });

    const elements = React.useRef(new Map<unknown, HTMLElement>());
    const positions = React.useRef(new Map<unknown, number>());
    const dragged = React.useRef<unknown>(undefined);
    const offset = React.useRef(0);

    const context = React.useMemo<ReorderContext>(
        () => ({ axis, latest, elements, positions, dragged, offset }),
        [axis],
    );

    React.useLayoutEffect(() => {
        for (const [value, element] of elements.current) {
            const start = axis === "y" ? element.offsetTop : element.offsetLeft;
            const before = positions.current.get(value);
            positions.current.set(value, start);
            if (before === undefined || before === start) continue;
            if (value === dragged.current) {
                offset.current += before - start;
                element.style.transform = translate(axis, offset.current);
                continue;
            }
            element.style.transition = "none";
            element.style.transform = translate(axis, before - start);
            element.getBoundingClientRect();
            element.style.transition = `transform ${SLIDE_MS}ms ease-out`;
            element.style.transform = "";
        }
    }, [values, axis]);

    return (
        <Context.Provider value={context}>
            <ul
                role={"list"}
                className={clsx(className, "relative flex gap-1.5", axis === "y" ? "flex-col" : "flex-row")}
            >
                {children}
            </ul>
        </Context.Provider>
    );
}

/**
 * The properties for {@link ReorderItem}
 */
export type ReorderItemProps<T> = {
    /** The value this item shows, one of the list's `values` */
    value: T;
    /** Label of the grip for assistive technology, such as "Move milk" */
    handleLabel: string;
    /** Called when a drag ends, to save the new order */
    onDragEnd?: () => void;
    /** Called when the item is tapped outside its grip */
    onClick?: (event: React.MouseEvent<HTMLDivElement>) => void;
    /** Additional classes for the item's frame */
    className?: string;
    /** The content, laid out in a row in front of the grip */
    children?: React.ReactNode;
};

/**
 * One item of a {@link ReorderList}: a framed row with the grip at its end, lifted and lit while dragged
 *
 * The grip is a 44px target on small screens.
 */
export function ReorderItem<T>(props: ReorderItemProps<T>) {
    const context = React.useContext(Context);
    if (!context) throw new Error("ReorderItem must be rendered inside a ReorderList");
    const { axis, elements, positions, dragged, offset } = context;
    const { value, onDragEnd } = props;

    const [dragging, setDragging] = React.useState(false);
    const self = React.useRef<HTMLLIElement>(null);
    const grab = React.useRef(0);

    const ref = React.useCallback(
        (node: HTMLLIElement | null) => {
            self.current = node;
            if (node) elements.current.set(value, node);
            else {
                elements.current.delete(value);
                positions.current.delete(value);
            }
        },
        [elements, positions, value],
    );

    /**
     * Ends a drag: the item slides into its place
     *
     * @param event The pointer leaving or cancelling the grip
     */
    function drop(event: React.PointerEvent<HTMLButtonElement>) {
        const node = self.current;
        if (!node || dragged.current !== value) return;
        if (event.currentTarget.hasPointerCapture(event.pointerId)) {
            event.currentTarget.releasePointerCapture(event.pointerId);
        }
        dragged.current = undefined;
        offset.current = 0;
        setDragging(false);
        node.style.transition = `transform ${SLIDE_MS}ms ease-out`;
        node.style.transform = "";
        onDragEnd?.();
    }

    return (
        <li
            ref={ref}
            data-dragging={dragging ? "" : undefined}
            className={clsx(
                "group/item relative",
                dragging && "z-10 drop-shadow-[0_0_12px_rgb(63_158_163/0.7)]",
                axis === "x" && "shrink-0",
            )}
        >
            <Cut
                line={"bg-atl-edge group-data-dragging/item:bg-atl-frame"}
                fill={"bg-atl-panel group-data-dragging/item:bg-atl-tile"}
                className={props.className}
                innerClassName={"flex-row items-center gap-3 pl-3"}
            >
                <div onClick={props.onClick} className={"flex min-w-0 grow items-center gap-3 py-2"}>
                    {props.children}
                </div>
                <button
                    type={"button"}
                    aria-label={props.handleLabel}
                    onPointerDown={(event) => {
                        const node = self.current;
                        if (!node || event.button !== 0) return;
                        event.preventDefault();
                        event.currentTarget.setPointerCapture(event.pointerId);
                        node.style.transition = "none";
                        grab.current = along(axis, event) - edge(axis, node);
                        offset.current = 0;
                        dragged.current = value;
                        setDragging(true);
                    }}
                    onPointerMove={(event) => {
                        const node = self.current;
                        if (!node || dragged.current !== value) return;
                        const pointer = along(axis, event);
                        offset.current = pointer - grab.current - (edge(axis, node) - offset.current);
                        node.style.transform = translate(axis, offset.current);

                        const [previous, next] = neighbours(context, value);
                        if (next && pointer > middle(axis, next)) move(context, value, 1);
                        else if (previous && pointer < middle(axis, previous)) move(context, value, -1);
                    }}
                    onPointerUp={drop}
                    onPointerCancel={drop}
                    onKeyDown={(event) => {
                        const back = axis === "y" ? "ArrowUp" : "ArrowLeft";
                        const forth = axis === "y" ? "ArrowDown" : "ArrowRight";
                        if (event.key !== back && event.key !== forth) return;
                        event.preventDefault();
                        move(context, value, event.key === back ? -1 : 1);
                        onDragEnd?.();
                    }}
                    className={clsx(
                        FOCUS,
                        "text-atl-mute flex size-11 shrink-0 cursor-grab touch-none items-center justify-center self-stretch sm:size-9",
                        "hover:text-atl-cyan active:bg-atl-wash-high active:text-atl-cyan group-data-dragging/item:text-atl-cyan group-data-dragging/item:cursor-grabbing",
                    )}
                >
                    <Bars2Icon aria-hidden={"true"} className={"size-5 sm:size-4"} />
                </button>
            </Cut>
        </li>
    );
}
