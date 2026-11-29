import React from "react";
import clsx from "clsx";
import * as Headless from "@headlessui/react";
import { LABEL, MARK } from "./shape.ts";
import { SIDEBAR_CLOSE } from "./sidebar.tsx";

/**
 * The properties for {@link Sheet}
 */
export type SheetProps = {
    /** Whether the sheet is shown */
    open: boolean;
    /** Called when the sheet asks to close: escape, a tap outside, swiping it down, a `SidebarItem` in it */
    onClose: () => void;
    /** The title above the content */
    title?: React.ReactNode;
    /** Label of the grab handle for assistive technology, it closes the sheet */
    closeLabel: string;
    /** The content, `SidebarItem`s close the sheet when tapped */
    children?: React.ReactNode;
};

/** How far the sheet has to be dragged down before it closes, in pixels */
const DISMISS_DISTANCE = 96;

/**
 * A sheet that slides up from the bottom edge: grab handle, title, scrolling content
 *
 * Swipe it down by its handle or title to close it. From the `sm` breakpoint on it floats
 * above the bottom edge.
 */
export function Sheet(props: SheetProps) {
    const [offset, setOffset] = React.useState(0);
    const start = React.useRef<number | null>(null);

    /**
     * Follow the finger while dragging down
     *
     * @param event the pointer move
     */
    const drag = (event: React.PointerEvent) => {
        if (start.current === null) return;
        setOffset(Math.max(0, event.clientY - start.current));
    };

    /**
     * Close the sheet when it was dragged far enough, snap back otherwise
     */
    const release = () => {
        if (start.current === null) return;
        start.current = null;
        if (offset > DISMISS_DISTANCE) props.onClose();
        setOffset(0);
    };

    return (
        <Headless.Dialog open={props.open} onClose={props.onClose} className={"relative z-30"}>
            <Headless.DialogBackdrop
                transition={true}
                className={"bg-atl-void/80 fixed inset-0 transition duration-200 data-closed:opacity-0"}
            />
            <div className={"fixed inset-x-0 bottom-0 flex justify-center sm:bottom-4 sm:px-4"}>
                <Headless.DialogPanel
                    transition={true}
                    style={offset ? { transform: `translateY(${offset}px)`, transition: "none" } : undefined}
                    className={clsx(
                        "border-atl-frame bg-atl-panel sm:border-x-atl-edge sm:border-b-atl-edge flex max-h-[85dvh] w-full flex-col border-t-[3px] sm:max-w-md sm:border-x sm:border-b",
                        "shadow-[0_-12px_40px_-12px_rgb(63_158_163/0.5)] transition duration-200 ease-out data-closed:translate-y-full sm:data-closed:translate-y-8 sm:data-closed:opacity-0",
                    )}
                >
                    <div
                        onPointerDown={(event) => {
                            start.current = event.clientY;
                            event.currentTarget.setPointerCapture(event.pointerId);
                        }}
                        onPointerMove={drag}
                        onPointerUp={release}
                        onPointerCancel={release}
                        className={"shrink-0 cursor-grab touch-none px-4 pt-2 pb-3 select-none"}
                    >
                        <button
                            type={"button"}
                            aria-label={props.closeLabel}
                            onClick={props.onClose}
                            className={"mx-auto flex h-6 w-16 cursor-pointer items-center justify-center"}
                        >
                            <span aria-hidden={"true"} className={"bg-atl-line h-1 w-10"} />
                        </button>
                        {props.title && (
                            <Headless.DialogTitle className={clsx(LABEL, "text-atl-ink mt-1 flex items-center gap-2")}>
                                <span aria-hidden={"true"} className={MARK} />
                                {props.title}
                            </Headless.DialogTitle>
                        )}
                    </div>
                    <div
                        className={
                            "min-h-0 overflow-y-auto overscroll-contain px-4 pb-[max(1rem,env(safe-area-inset-bottom))]"
                        }
                    >
                        <SIDEBAR_CLOSE.Provider value={props.onClose}>{props.children}</SIDEBAR_CLOSE.Provider>
                    </div>
                </Headless.DialogPanel>
            </div>
        </Headless.Dialog>
    );
}
