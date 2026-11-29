import React from "react";
import clsx from "clsx";
import * as Headless from "@headlessui/react";
import { Cut } from "./cut.tsx";

/**
 * The properties for {@link Input}
 */
export type InputProps = {
    /** Additional classes */
    className?: string;
} & Omit<Headless.InputProps, "className">;

/**
 * The frame colours of a text control: teal on hover and focus, red when invalid
 */
export const CONTROL_LINE =
    "bg-atl-line has-[[data-hover]]:bg-atl-frame has-[[data-focus]]:bg-atl-cyan has-[[data-invalid]]:bg-atl-alert has-[[data-disabled]]:opacity-50";

/**
 * A text input: a black field in a thin frame with the chamfered corner
 *
 * Its text is 16px on small screens, smaller text makes iOS zoom in on focus.
 */
export const Input = React.forwardRef(function Input(props: InputProps, ref: React.ForwardedRef<HTMLInputElement>) {
    const { className, ...other } = props;

    return (
        <span data-slot={"control"} className={clsx(className, "block w-full")}>
            <Cut size={"sm"} line={CONTROL_LINE} fill={"bg-atl-void"}>
                <Headless.Input
                    ref={ref}
                    {...other}
                    className={
                        "text-atl-ink placeholder:text-atl-mute block w-full appearance-none bg-transparent px-3 py-2.5 text-base/6 outline-none sm:py-1.5 sm:text-sm/6 [&::-webkit-datetime-edit-fields-wrapper]:p-0"
                    }
                />
            </Cut>
        </span>
    );
});
