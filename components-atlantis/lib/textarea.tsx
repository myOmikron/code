import React from "react";
import clsx from "clsx";
import * as Headless from "@headlessui/react";
import { Cut } from "./cut.tsx";
import { CONTROL_LINE } from "./input.tsx";

/**
 * The properties for {@link Textarea}
 */
export type TextareaProps = {
    /** Additional classes */
    className?: string;
    /**
     * Let the user drag its height, `false` by default
     *
     * The grip sits in the chamfered corner and is partly cut off, and a phone has no use for it.
     */
    resizable?: boolean;
    /** Grow with its content instead of scrolling, from `rows` up */
    autoGrow?: boolean;
} & Omit<Headless.TextareaProps, "as" | "className">;

/**
 * A multi-line text input in the frame of an `Input`, with its states
 *
 * Its text is 16px on small screens, smaller text makes iOS zoom in on focus.
 */
export const Textarea = React.forwardRef(function Textarea(
    props: TextareaProps,
    ref: React.ForwardedRef<HTMLTextAreaElement>,
) {
    const { className, resizable = false, autoGrow = false, rows = 3, ...other } = props;

    return (
        <span data-slot={"control"} className={clsx(className, "block w-full")}>
            <Cut size={"sm"} line={CONTROL_LINE} fill={"bg-atl-void"}>
                <Headless.Textarea
                    ref={ref}
                    rows={rows}
                    {...other}
                    className={clsx(
                        "text-atl-ink placeholder:text-atl-mute block w-full appearance-none bg-transparent px-3 py-2.5 text-base/6 outline-none sm:py-1.5 sm:text-sm/6",
                        resizable ? "resize-y" : "resize-none",
                        autoGrow && "field-sizing-content",
                    )}
                />
            </Cut>
        </span>
    );
});
