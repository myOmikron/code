import React from "react";
import clsx from "clsx";
import * as Headless from "@headlessui/react";
import { ChevronUpDownIcon } from "@heroicons/react/16/solid";
import { Cut } from "./cut.tsx";
import { CONTROL_LINE } from "./input.tsx";
import { CUT, CUT_INNER, LABEL, MARK } from "./shape.ts";

/** Which options of the surrounding {@link Combobox} cannot be picked, see its `optionDisabled` */
const OptionDisabledContext = React.createContext<((value: never) => boolean) | undefined>(undefined);

/**
 * The properties for {@link Combobox}
 */
export type ComboboxProps<T> = {
    /** Every option, narrowed down while typing */
    options: T[];
    /** The text of an option, shown in the input once it is picked and matched against the query */
    displayValue: (value: T | null) => string | undefined;
    /** Whether an option matches the query, by default its `displayValue` contains it ignoring case */
    filter?: (value: T, query: string) => boolean;
    /**
     * Offer the typed text itself as the last option when no option is named exactly like it
     *
     * Turns the query into a value, for an item that is not on the list yet.
     */
    create?: (query: string) => T;
    /** Which options cannot be picked and are skipped by the keyboard, such as a {@link ComboboxHeading} */
    optionDisabled?: (value: T) => boolean;
    /** Placeholder of the input */
    placeholder?: string;
    /** Focus the input on mount */
    autoFocus?: boolean;
    /** Label for assistive technology when no `Label` names the combobox */
    "aria-label"?: string;
    /** Called with the query on every keystroke, to load `options` from a server */
    onQueryChange?: (query: string) => void;
    /** Where the suggestions open, `bottom` by default */
    anchor?: "top" | "bottom";
    /** Additional classes for the control */
    className?: string;
    /** Renders one option as a {@link ComboboxOption} */
    children: (value: NonNullable<T>) => React.ReactElement;
} & Omit<Headless.ComboboxProps<T, false>, "as" | "multiple" | "children" | "className" | "virtual">;

/**
 * A text input that suggests options while typing, generic over the value
 *
 * The suggestions open in a chamfered popup like a `Listbox`'s. Its text is 16px on small screens,
 * smaller text makes iOS zoom in on focus.
 */
export function Combobox<T>(props: ComboboxProps<T>) {
    const {
        options,
        displayValue,
        filter,
        create,
        optionDisabled,
        placeholder,
        autoFocus,
        "aria-label": ariaLabel,
        onQueryChange,
        anchor = "bottom",
        className,
        children,
        ...other
    } = props;
    const [query, setQuery] = React.useState("");

    const needle = query.trim().toLowerCase();
    const matches =
        needle === ""
            ? options
            : options.filter((option) =>
                  filter ? filter(option, query) : displayValue(option)?.toLowerCase().includes(needle),
              );
    const named = options.some((option) => displayValue(option)?.trim().toLowerCase() === needle);
    const shown = create && needle !== "" && !named ? [...matches, create(query.trim())] : matches;

    return (
        <OptionDisabledContext.Provider value={optionDisabled as ((value: never) => boolean) | undefined}>
            <Headless.Combobox
                {...other}
                multiple={false}
                onClose={() => {
                    setQuery("");
                    onQueryChange?.("");
                }}
            >
                <span data-slot={"control"} className={clsx(className, "block w-full")}>
                    <Cut size={"sm"} line={CONTROL_LINE} fill={"bg-atl-void"} innerClassName={"relative"}>
                        <Headless.ComboboxInput
                            autoFocus={autoFocus}
                            aria-label={ariaLabel}
                            placeholder={placeholder}
                            displayValue={(option: T | null) => displayValue(option) ?? ""}
                            onChange={(event) => {
                                setQuery(event.target.value);
                                onQueryChange?.(event.target.value);
                            }}
                            className={
                                "text-atl-ink placeholder:text-atl-mute block w-full appearance-none bg-transparent py-2.5 pr-11 pl-3 text-base/6 outline-none sm:py-1.5 sm:pr-9 sm:text-sm/6"
                            }
                        />
                        <Headless.ComboboxButton
                            className={
                                "group text-atl-mute data-hover:text-atl-cyan data-active:text-atl-cyan absolute inset-y-0 right-0 flex w-11 cursor-pointer items-center justify-center outline-none sm:w-9"
                            }
                        >
                            <ChevronUpDownIcon aria-hidden={"true"} className={"size-4"} />
                        </Headless.ComboboxButton>
                    </Cut>
                </span>
                {shown.length > 0 && (
                    <Headless.ComboboxOptions
                        transition={true}
                        anchor={{ to: `${anchor} start`, gap: 6, padding: 16 }}
                        className={clsx(
                            CUT.md,
                            "bg-atl-frame z-50 flex w-(--input-width) min-w-48 flex-col p-px outline-none select-none [--anchor-max-height:18rem] max-sm:[--anchor-max-height:50vh]",
                            "transition duration-100 ease-out data-closed:opacity-0",
                            anchor === "bottom" ? "data-closed:-translate-y-1" : "data-closed:translate-y-1",
                        )}
                    >
                        <div
                            className={clsx(
                                CUT_INNER.md,
                                "bg-atl-void flex min-h-0 flex-col gap-0.5 overflow-y-auto overscroll-contain p-1",
                            )}
                        >
                            {shown.map((option, index) => (
                                <React.Fragment key={index}>{children(option as NonNullable<T>)}</React.Fragment>
                            ))}
                        </div>
                    </Headless.ComboboxOptions>
                )}
            </Headless.Combobox>
        </OptionDisabledContext.Provider>
    );
}

/**
 * The properties for {@link ComboboxOption}
 */
export type ComboboxOptionProps<T> = {
    /** Additional classes */
    className?: string;
    /** A {@link ComboboxLabel}, optionally led by an icon and followed by a {@link ComboboxDescription} */
    children?: React.ReactNode;
} & Omit<Headless.ComboboxOptionProps<"div", T>, "as" | "className" | "children">;

/**
 * One suggestion of a {@link Combobox}, the picked one marked by the teal square
 *
 * At least 44px tall on small screens.
 */
export function ComboboxOption<T>(props: ComboboxOptionProps<T>) {
    const { className, children, disabled, ...other } = props;
    const optionDisabled = React.useContext(OptionDisabledContext) as ((value: T) => boolean) | undefined;
    return (
        <Headless.ComboboxOption
            {...other}
            disabled={disabled || optionDisabled?.(props.value) === true}
            className={clsx(
                className,
                "group/option text-atl-ink relative flex min-w-0 cursor-pointer items-center gap-2.5 py-3 pr-3 pl-7 text-base/5 sm:py-1.5 sm:text-sm/6",
                "data-focus:bg-atl-wash-high data-focus:*:data-[slot=icon]:text-atl-cyan",
                "data-disabled:cursor-default data-disabled:opacity-50",
                "*:data-[slot=icon]:text-atl-mute *:data-[slot=icon]:size-4 *:data-[slot=icon]:shrink-0",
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
        </Headless.ComboboxOption>
    );
}

/**
 * The properties for {@link ComboboxHeading}
 */
export type ComboboxHeadingProps<T> = {
    /** Additional classes */
    className?: string;
    /** The heading */
    children?: React.ReactNode;
} & Omit<Headless.ComboboxOptionProps<"div", T>, "as" | "className" | "children" | "disabled">;

/**
 * A heading over a group of suggestions of a {@link Combobox}
 *
 * One of the `options` like any other, so it takes a `value` of its own and is listed where the
 * group begins; the Combobox's `optionDisabled` has to name it so it is neither picked nor reached
 * by the keyboard.
 */
export function ComboboxHeading<T>(props: ComboboxHeadingProps<T>) {
    const { className, children, ...other } = props;
    return (
        <Headless.ComboboxOption
            {...other}
            disabled={true}
            className={clsx(
                className,
                LABEL,
                "text-atl-frame block w-full cursor-default px-2.5 pt-2.5 pb-1 select-none",
            )}
        >
            {children}
        </Headless.ComboboxOption>
    );
}

/**
 * The name of a {@link ComboboxOption}
 */
export function ComboboxLabel(props: React.ComponentPropsWithoutRef<"span">) {
    const { className, ...other } = props;
    return <span {...other} className={clsx(className, "truncate")} />;
}

/**
 * Detail after a {@link ComboboxLabel}, such as the aisle or the last amount
 */
export function ComboboxDescription(props: React.ComponentPropsWithoutRef<"span">) {
    const { className, ...other } = props;
    return <span {...other} className={clsx(className, "text-atl-mute flex-1 truncate")} />;
}
