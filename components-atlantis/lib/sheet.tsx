import React from "react";
import clsx from "clsx";
import * as Headless from "@headlessui/react";
import { LABEL, MARK } from "./shape.ts";
import { useSheetDrag } from "./sheet-drag.ts";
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

/**
 * A sheet that slides up from the bottom edge: grab handle, title, scrolling content
 *
 * On a phone, swipe it down to close it: by its handle or title, or anywhere once the
 * content is scrolled to the top. From the `sm` breakpoint on it floats above the bottom edge.
 */
export function Sheet(props: SheetProps) {
    const sheet = useSheetDrag(props.onClose);

    return (
        <Headless.Dialog open={props.open} onClose={props.onClose} className={"relative z-30"}>
            <Headless.DialogBackdrop
                ref={sheet.backdrop}
                transition={true}
                className={"bg-atl-void/80 fixed inset-0 transition duration-200 data-closed:opacity-0"}
            />
            <div className={"fixed inset-x-0 bottom-0 flex justify-center sm:bottom-4 sm:px-4"}>
                <Headless.DialogPanel
                    ref={sheet.panel}
                    transition={true}
                    className={clsx(
                        "border-atl-frame bg-atl-panel sm:border-x-atl-edge sm:border-b-atl-edge flex max-h-[85dvh] w-full flex-col border-t-[3px] sm:max-w-md sm:border-x sm:border-b",
                        "shadow-[0_-12px_40px_-12px_rgb(63_158_163/0.5)] transition duration-200 ease-out data-closed:translate-y-full sm:data-closed:translate-y-8 sm:data-closed:opacity-0",
                    )}
                >
                    <div data-sheet-handle={true} className={"shrink-0 touch-none px-4 pt-2 pb-3 select-none"}>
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
