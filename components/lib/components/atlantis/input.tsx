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
 * Wraps an {@link Input} with an icon before or after it, each carrying `data-slot="icon"`
 */
export function InputGroup(props: React.ComponentPropsWithoutRef<"span">) {
    const { className, ...other } = props;
    return (
        <span
            data-slot={"control"}
            {...other}
            className={clsx(
                className,
                "relative isolate block",
                "has-[[data-slot=icon]:first-child]:[&_input]:pl-10 has-[[data-slot=icon]:last-child]:[&_input]:pr-10",
                "*:data-[slot=icon]:text-atl-mute *:data-[slot=icon]:pointer-events-none *:data-[slot=icon]:absolute *:data-[slot=icon]:top-1/2 *:data-[slot=icon]:z-10 *:data-[slot=icon]:size-4 *:data-[slot=icon]:-translate-y-1/2",
                "[&>[data-slot=icon]:first-child]:left-3 [&>[data-slot=icon]:last-child]:right-3",
                "has-[[data-focus]]:*:data-[slot=icon]:text-atl-cyan",
            )}
        />
    );
}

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
