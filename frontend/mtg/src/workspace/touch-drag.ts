/**
 * Dragging Tabs with a finger.
 *
 * The docking library drags with the browser's own drag and drop. Whether a finger can start that, and
 * whether the browser opens a context menu at the same time, differs between Android, iPadOS and
 * their browsers. So the gesture is read here, the same way everywhere, and the library is handed the
 * drag events it would have got from a mouse: hold a Tab until it lifts, then drag it. A finger that
 * moves earlier scrolls the strip, and one that lets go without moving opens the Tab's menu.
 */

/** How long a finger rests on a Tab until it lifts, in ms; below what browsers take for a long press */
const HOLD = 320;

/** How far a finger may stray while it rests, in pixels */
const SLOP = 10;

/** Where a finger is, in the window */
export type TouchPoint = {
    /** From the left */
    x: number;
    /** From the top */
    y: number;
};

/** What the drag happens in */
export type TouchDragOptions = {
    /** The docking library's root, which takes the drag events */
    layout: () => HTMLElement | null;
    /** Finds the draggable Tab under a touched element, `null` beside the Tabs */
    tabAt: (target: Element) => HTMLElement | null;
    /** Opens the menu of a Tab that was held without being dragged */
    onHold: (tab: HTMLElement, at: TouchPoint) => void;
};

/** A finger on a Tab */
type Gesture = {
    /** Identifies the finger */
    finger: number;
    /** The Tab */
    tab: HTMLElement;
    /** Where the finger went down */
    from: TouchPoint;
    /** Lifts the Tab */
    timer: ReturnType<typeof setTimeout>;
    /** The Tab's image under the finger, `null` until it lifted */
    ghost: HTMLElement | null;
    /** Whether the library knows of the drag */
    dragging: boolean;
};

/**
 * Tells the docking library about a drag
 *
 * @param type the drag event
 * @param target the element it happens on
 * @param at where the finger is
 */
function tell(type: string, target: Element, at: TouchPoint) {
    const event = new MouseEvent(type, { bubbles: true, cancelable: true, clientX: at.x, clientY: at.y });
    const dataTransfer = {
        effectAllowed: "none",
        dropEffect: "none",
        types: [],
        setData: () => undefined,
        getData: () => "",
        setDragImage: () => undefined,
    };
    Object.defineProperty(event, "dataTransfer", { value: dataTransfer });
    target.dispatchEvent(event);
}

/**
 * A copy of a Tab's button that follows the finger, above it so that the finger does not hide it
 *
 * @param tab the button
 *
 * @returns the copy, already on the page
 */
function ghostOf(tab: HTMLElement): HTMLElement {
    const label = tab.querySelector("[data-tab-label]") ?? tab;
    const ghost = document.createElement("div");
    const copy = label.cloneNode(true) as HTMLElement;
    copy.removeAttribute("data-tab-label");
    ghost.append(copy);
    ghost.dataset.tabGhost = "";
    ghost.ariaHidden = "true";
    ghost.className =
        "pointer-events-none fixed top-0 left-0 z-50 rounded-(--radius-control) bg-(--surface-popover) px-3 py-2 text-sm font-medium text-zinc-950 shadow-lg ring-2 ring-(--color-brand-500) dark:text-white";
    document.body.append(ghost);
    return ghost;
}

/**
 * Puts the copy of a Tab above the finger, inside the window
 *
 * @param ghost the copy
 * @param at where the finger is
 */
function follow(ghost: HTMLElement, at: TouchPoint) {
    const { offsetWidth: width, offsetHeight: height } = ghost;
    const x = Math.min(Math.max(at.x - width / 2, 0), window.innerWidth - width);
    const y = Math.max(at.y - height * 1.4, 0);
    ghost.style.transform = `translate(${x}px, ${y}px)`;
}

/**
 * Lets a finger drag the Tabs in an area
 *
 * @param area holds the docking library
 * @param options how to reach the library and its Tabs
 *
 * @returns the way to stop
 */
export function connectTouchDrag(area: HTMLElement, options: TouchDragOptions): () => void {
    let gesture: Gesture | null = null;

    /** Forgets the finger, and ends a drag that did not end in a drop */
    function end() {
        if (gesture === null) return;
        clearTimeout(gesture.timer);
        gesture.ghost?.remove();
        const { dragging, tab } = gesture;
        gesture = null;
        if (dragging) tell("dragend", tab, { x: 0, y: 0 });
    }

    /**
     * Finds the finger of the gesture
     *
     * @param event the event
     *
     * @returns where it is, `null` where the event is about another finger
     */
    function finger(event: TouchEvent): TouchPoint | null {
        const touch = [...event.changedTouches].find((entry) => entry.identifier === gesture?.finger);
        return touch === undefined ? null : { x: touch.clientX, y: touch.clientY };
    }

    const onStart = (event: TouchEvent) => {
        if (event.touches.length > 1) {
            end();
            return;
        }
        const tab = event.target instanceof Element ? options.tabAt(event.target) : null;
        if (tab === null) return;
        const [touch] = event.changedTouches;
        const from = { x: touch.clientX, y: touch.clientY };
        gesture = {
            finger: touch.identifier,
            tab,
            from,
            ghost: null,
            dragging: false,
            timer: setTimeout(() => {
                if (gesture === null) return;
                gesture.ghost = ghostOf(tab);
                follow(gesture.ghost, from);
            }, HOLD),
        };
    };

    const onMove = (event: TouchEvent) => {
        const at = finger(event);
        if (gesture === null || at === null) return;
        const strayed = Math.hypot(at.x - gesture.from.x, at.y - gesture.from.y) > SLOP;
        if (gesture.ghost === null) {
            if (strayed) end();
            return;
        }
        event.preventDefault();
        const layout = options.layout();
        if (layout === null) return;
        if (!gesture.dragging) {
            if (!strayed) return;
            gesture.dragging = true;
            tell("dragstart", gesture.tab, gesture.from);
            tell("dragenter", layout, at);
        }
        follow(gesture.ghost, at);
        tell("dragover", layout, at);
    };

    const onEnd = (event: TouchEvent) => {
        const at = finger(event);
        if (gesture === null || at === null) return;
        const { ghost, dragging, tab } = gesture;
        if (ghost !== null) event.preventDefault();
        const layout = options.layout();
        if (dragging && layout !== null) tell("drop", layout, at);
        end();
        if (ghost !== null && !dragging) options.onHold(tab, at);
    };

    /**
     * Keeps the browser from starting its own drag or menu for a finger
     *
     * @param event the event
     */
    const refuse = (event: Event) => {
        if (gesture === null || !event.isTrusted) return;
        event.preventDefault();
        event.stopPropagation();
    };

    area.addEventListener("touchstart", onStart, { passive: true });
    area.addEventListener("touchmove", onMove, { passive: false });
    area.addEventListener("touchend", onEnd, { passive: false });
    area.addEventListener("touchcancel", end);
    area.addEventListener("dragstart", refuse, true);
    area.addEventListener("contextmenu", refuse, true);
    return () => {
        end();
        area.removeEventListener("touchstart", onStart);
        area.removeEventListener("touchmove", onMove);
        area.removeEventListener("touchend", onEnd);
        area.removeEventListener("touchcancel", end);
        area.removeEventListener("dragstart", refuse, true);
        area.removeEventListener("contextmenu", refuse, true);
    };
}
