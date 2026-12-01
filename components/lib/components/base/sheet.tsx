import type React from "react";
import clsx from "clsx";
import * as Headless from "@headlessui/react";
import { useSheetDrag } from "./sheet-drag";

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
 * On a phone, swipe it down to close it: by its handle or title, or anywhere once the content is
 * scrolled to the top. From the `sm` breakpoint on it floats above the bottom edge.
 */
export function Sheet(props: SheetProps) {
    const sheet = useSheetDrag(props.onClose);

    return (
        <Headless.Dialog open={props.open} onClose={props.onClose} className="relative z-30">
            <Headless.DialogBackdrop
                ref={sheet.backdrop}
                transition
                className="fixed inset-0 bg-zinc-950/25 transition duration-200 data-closed:opacity-0 dark:bg-zinc-950/50"
            />
            <div className="fixed inset-x-0 bottom-0 flex justify-center sm:bottom-4 sm:px-4">
                <Headless.DialogPanel
                    ref={sheet.panel}
                    transition
                    className={clsx(
                        "flex max-h-[85dvh] w-full flex-col rounded-t-3xl bg-white shadow-lg ring-1 ring-zinc-950/10 sm:max-w-md sm:rounded-2xl dark:bg-zinc-900 dark:ring-white/10",
                        "transition duration-200 ease-out data-closed:translate-y-full sm:data-closed:translate-y-8 sm:data-closed:opacity-0",
                    )}
                >
                    <div data-sheet-handle className="shrink-0 touch-none px-4 pt-2 pb-3 select-none">
                        <button
                            type="button"
                            aria-label={props.closeLabel}
                            onClick={props.onClose}
                            className="mx-auto flex h-6 w-16 cursor-pointer items-center justify-center"
                        >
                            <span aria-hidden="true" className="h-1 w-9 rounded-full bg-zinc-300 dark:bg-zinc-600" />
                        </button>
                        {props.title && (
                            <Headless.DialogTitle className="mt-1 px-2 text-base/6 font-semibold text-zinc-950 sm:text-sm/6 dark:text-white">
                                {props.title}
                            </Headless.DialogTitle>
                        )}
                    </div>
                    <div className="min-h-0 overflow-y-auto overscroll-contain px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
                        {props.children}
                    </div>
                </Headless.DialogPanel>
            </div>
        </Headless.Dialog>
    );
}
