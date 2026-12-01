import React from "react";
import clsx from "clsx";
import * as Headless from "@headlessui/react";
import { ChevronUpDownIcon } from "@heroicons/react/16/solid";
import { CUT, CUT_INNER, MARK } from "./shape.ts";

/**
 * The properties for {@link Listbox}
 */
export type ListboxProps<T> = {
    /** Additional classes for the button */
    className?: string;
    /** Shown while nothing is selected */
    placeholder?: React.ReactNode;
    /** Focus the button on mount */
    autoFocus?: boolean;
    /** Label for assistive technology when no `Label` names the listbox */
    "aria-label"?: string;
    /** The {@link ListboxOption}s */
    children?: React.ReactNode;
} & Omit<Headless.ListboxProps<typeof React.Fragment, T>, "as" | "multiple">;

/**
 * Pick one value out of a list, generic over the value
 *
 * The button shows the selected option's {@link ListboxLabel} and icon.
 */
export function Listbox<T>(props: ListboxProps<T>) {
    const { className, placeholder, autoFocus, "aria-label": ariaLabel, children: options, ...other } = props;
    return (
        <Headless.Listbox {...other} multiple={false}>
            <Headless.ListboxButton
                autoFocus={autoFocus}
                data-slot={"control"}
                aria-label={ariaLabel}
                className={clsx(
                    className,
                    CUT.sm,
                    "group bg-atl-line flex w-full cursor-pointer p-px text-left outline-none",
                    "data-hover:bg-atl-frame data-open:bg-atl-frame data-focus:bg-atl-cyan data-invalid:bg-atl-alert",
                    "data-disabled:cursor-default data-disabled:opacity-50",
                )}
            >
                <span
                    className={clsx(
                        CUT_INNER.sm,
                        "bg-atl-void text-atl-ink relative flex grow items-center py-2.5 pr-9 pl-3 text-base/6 sm:py-1.5 sm:text-sm/6",
                    )}
                >
                    <Headless.ListboxSelectedOption
                        as={React.Fragment}
                        options={options}
                        placeholder={placeholder && <span className={"text-atl-mute"}>{placeholder}</span>}
                    />
                    <ChevronUpDownIcon
                        className={
                            "text-atl-mute group-data-hover:text-atl-cyan pointer-events-none absolute right-2.5 size-4"
                        }
                    />
                </span>
            </Headless.ListboxButton>
            <Headless.ListboxOptions
                transition={true}
                anchor={{ to: "bottom start", gap: 6 }}
                className={clsx(
                    CUT.md,
                    "bg-atl-frame z-50 w-(--button-width) min-w-48 p-px outline-none select-none [--anchor-max-height:18rem]",
                    "transition duration-100 ease-out data-closed:-translate-y-1 data-closed:opacity-0",
                )}
            >
                <div className={clsx(CUT_INNER.md, "bg-atl-void flex flex-col gap-0.5 p-1")}>{options}</div>
            </Headless.ListboxOptions>
        </Headless.Listbox>
    );
}

/**
 * The properties for {@link ListboxOption}
 */
export type ListboxOptionProps<T> = {
    /** Additional classes */
    className?: string;
    /** A {@link ListboxLabel}, optionally led by an icon and followed by a {@link ListboxDescription} */
    children?: React.ReactNode;
} & Omit<Headless.ListboxOptionProps<"div", T>, "as" | "className" | "children">;

const OPTION_CONTENT = clsx(
    "flex min-w-0 items-center gap-2.5",
    "*:data-[slot=icon]:size-4 *:data-[slot=icon]:shrink-0 *:data-[slot=icon]:text-atl-mute",
);

/**
 * One choice of a {@link Listbox}, the selected one marked by the teal square
 */
export function ListboxOption<T>(props: ListboxOptionProps<T>) {
    const { className, children, ...other } = props;
    return (
        <Headless.ListboxOption {...other} as={React.Fragment}>
            {({ selectedOption }) =>
                selectedOption ? (
                    <div className={clsx(className, OPTION_CONTENT, "*:data-[slot=description]:hidden")}>
                        {children}
                    </div>
                ) : (
                    <div
                        className={clsx(
                            className,
                            OPTION_CONTENT,
                            "group/option text-atl-ink relative cursor-pointer py-3 pr-3 pl-7 text-base/6 sm:py-1.5 sm:text-sm/6",
                            "data-focus:bg-atl-wash-high data-focus:*:data-[slot=icon]:text-atl-cyan",
                            "data-disabled:cursor-default data-disabled:opacity-50",
                        )}
                    >
                        <span
                            aria-hidden={"true"}
                            className={clsx(
                                MARK,
                                "absolute top-1/2 left-2.5 hidden -translate-y-1/2 group-data-selected/option:block",
                            )}
                        />
                        {children}
                    </div>
                )
            }
        </Headless.ListboxOption>
    );
}

/**
 * The name of a {@link ListboxOption}
 */
export function ListboxLabel(props: React.ComponentPropsWithoutRef<"span">) {
    const { className, ...other } = props;
    return <span {...other} className={clsx(className, "truncate")} />;
}

/**
 * Detail after a {@link ListboxLabel}, left out of the button
 */
export function ListboxDescription(props: React.ComponentPropsWithoutRef<"span">) {
    const { className, ...other } = props;
    return <span data-slot={"description"} {...other} className={clsx(className, "text-atl-mute flex-1 truncate")} />;
}
