import React from "react";
import clsx from "clsx";
import * as Headless from "@headlessui/react";
import { ChevronUpDownIcon } from "@heroicons/react/16/solid";
import { Cut } from "./cut.tsx";
import { CONTROL_LINE } from "./input.tsx";

/**
 * The properties for {@link Select}
 */
export type SelectProps = {
    /** Additional classes */
    className?: string;
} & Omit<Headless.SelectProps, "as" | "className">;

/**
 * A native select in the frame of an `Input`, phones open their own picker
 *
 * A `Listbox` is generic over its value and preferred; this one yields strings. Its text is 16px on
 * small screens, smaller text makes iOS zoom in on focus.
 */
export const Select = React.forwardRef(function Select(props: SelectProps, ref: React.ForwardedRef<HTMLSelectElement>) {
    const { className, multiple, ...other } = props;

    return (
        <span data-slot={"control"} className={clsx(className, "group block w-full")}>
            <Cut size={"sm"} line={CONTROL_LINE} fill={"bg-atl-void"} innerClassName={"relative"}>
                <Headless.Select
                    ref={ref}
                    multiple={multiple}
                    {...other}
                    className={clsx(
                        "text-atl-ink block w-full cursor-pointer appearance-none bg-transparent py-2.5 pl-3 text-base/6 scheme-dark outline-none sm:py-1.5 sm:text-sm/6",
                        "*:bg-atl-void [&_optgroup]:font-atl-display data-disabled:cursor-default",
                        multiple ? "pr-3" : "pr-9",
                    )}
                />
                {!multiple && (
                    <ChevronUpDownIcon
                        aria-hidden={"true"}
                        className={
                            "text-atl-mute group-has-[[data-hover]]:text-atl-cyan pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2"
                        }
                    />
                )}
            </Cut>
        </span>
    );
});
