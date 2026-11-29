import React from "react";
import clsx from "clsx";
import * as Headless from "@headlessui/react";
import { Cut } from "./cut.tsx";
import { useSheetDrag } from "./sheet-drag.ts";
import { LABEL, MARK } from "./shape.ts";

const SIZES = {
    sm: "sm:max-w-sm",
    md: "sm:max-w-md",
    lg: "sm:max-w-lg",
    xl: "sm:max-w-xl",
    "2xl": "sm:max-w-2xl",
};

/**
 * The properties for {@link Dialog}
 */
export type DialogProps = {
    /** Whether the dialog is shown */
    open: boolean;
    /** Called when the dialog asks to close: escape, a click outside, a `CloseButton` */
    onClose: (value: boolean) => void;
    /** The panel's maximum width, `lg` by default */
    size?: keyof typeof SIZES;
    /** Additional classes for the content */
    className?: string;
    /** Title, description, body and actions */
    children?: React.ReactNode;
};

/**
 * A modal console panel in a teal frame over a dimmed backdrop
 *
 * On small screens it docks to the bottom edge, and swiping it down closes it.
 */
export function Dialog(props: DialogProps) {
    const { size = "lg" } = props;
    const sheet = useSheetDrag(() => props.onClose(false));

    return (
        <Headless.Dialog open={props.open} onClose={props.onClose}>
            <Headless.DialogBackdrop
                ref={sheet.backdrop}
                transition={true}
                className={"bg-atl-void/80 fixed inset-0 transition duration-200 data-closed:opacity-0"}
            />
            <div className={"fixed inset-0 w-screen overflow-y-auto pt-6 sm:pt-0"}>
                <div
                    className={
                        "grid min-h-full grid-rows-[1fr_auto] justify-items-center sm:grid-rows-[1fr_auto_3fr] sm:p-4"
                    }
                >
                    <Headless.DialogPanel
                        ref={sheet.panel}
                        transition={true}
                        className={clsx(
                            SIZES[size],
                            "row-start-2 w-full drop-shadow-[0_0_18px_rgb(63_158_163/0.45)]",
                            "transition duration-200 data-closed:translate-y-8 data-closed:opacity-0 sm:data-closed:translate-y-0 sm:data-closed:scale-95",
                        )}
                    >
                        <Cut
                            line={"bg-atl-frame"}
                            fill={"bg-atl-panel"}
                            innerClassName={clsx(
                                props.className,
                                "p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:pb-6",
                            )}
                        >
                            <div
                                aria-hidden={"true"}
                                data-sheet-handle={true}
                                className={"-mx-6 -mt-6 flex touch-none justify-center pt-2 pb-4 sm:hidden"}
                            >
                                <span className={"bg-atl-line h-1 w-10"} />
                            </div>
                            {props.children}
                        </Cut>
                    </Headless.DialogPanel>
                </div>
            </div>
        </Headless.Dialog>
    );
}

/**
 * The properties for {@link DialogTitle}
 */
export type DialogTitleProps = {
    /** Additional classes */
    className?: string;
    /** The title */
    children?: React.ReactNode;
};

/**
 * The title of a {@link Dialog}, read out when it opens
 */
export function DialogTitle(props: DialogTitleProps) {
    return (
        <Headless.DialogTitle className={clsx(props.className, LABEL, "text-atl-ink mb-4 flex items-center gap-2")}>
            <span aria-hidden={"true"} className={MARK} />
            {props.children}
        </Headless.DialogTitle>
    );
}

/**
 * The text below a {@link DialogTitle}, read out when the dialog opens
 */
export function DialogDescription(props: DialogTitleProps) {
    return (
        <Headless.Description className={clsx(props.className, "text-atl-ink text-sm/6")}>
            {props.children}
        </Headless.Description>
    );
}

/**
 * The content of a {@link Dialog}
 */
export function DialogBody(props: React.ComponentPropsWithoutRef<"div">) {
    const { className, ...other } = props;
    return <div {...other} className={clsx(className, "mt-5")} />;
}

/**
 * The buttons of a {@link Dialog}, the primary one goes last
 */
export function DialogActions(props: React.ComponentPropsWithoutRef<"div">) {
    const { className, ...other } = props;
    return (
        <div
            {...other}
            className={clsx(
                className,
                "mt-6 flex flex-col-reverse items-center justify-end gap-2 *:w-full sm:flex-row sm:*:w-auto",
            )}
        />
    );
}
