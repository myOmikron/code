import React from "react";
import clsx from "clsx";
import * as Headless from "@headlessui/react";
import { Cut } from "./cut.tsx";
import { CONTROL_LINE } from "./input.tsx";

/**
 * The properties for {@link DateInput}, {@link TimeInput} and {@link DateTimeInput}
 */
export type DateInputProps = {
    /** Additional classes */
    className?: string;
} & Omit<Headless.InputProps, "className" | "type">;

/**
 * The native input types behind the date and time controls
 */
type DateType = "date" | "time" | "datetime-local";

/**
 * The properties for {@link DateControl}
 */
type DateControlProps = DateInputProps & {
    /** The native input type */
    type: DateType;
};

/**
 * The native date and time fields reset to the console's look: no padding of their own, text on the
 * left, the picker's button in the frame's teal and a fixed height while empty
 */
const NATIVE = clsx(
    "scheme-dark",
    "[&::-webkit-date-and-time-value]:min-h-6 [&::-webkit-date-and-time-value]:text-left",
    "[&::-webkit-datetime-edit]:p-0 [&::-webkit-datetime-edit-fields-wrapper]:p-0",
    "[&::-webkit-datetime-edit-day-field]:p-0 [&::-webkit-datetime-edit-month-field]:p-0 [&::-webkit-datetime-edit-year-field]:p-0",
    "[&::-webkit-datetime-edit-hour-field]:p-0 [&::-webkit-datetime-edit-minute-field]:p-0 [&::-webkit-datetime-edit-meridiem-field]:p-0",
    "[&::-webkit-datetime-edit-day-field]:focus:bg-atl-frame [&::-webkit-datetime-edit-day-field]:focus:text-atl-on",
    "[&::-webkit-datetime-edit-month-field]:focus:bg-atl-frame [&::-webkit-datetime-edit-month-field]:focus:text-atl-on",
    "[&::-webkit-datetime-edit-year-field]:focus:bg-atl-frame [&::-webkit-datetime-edit-year-field]:focus:text-atl-on",
    "[&::-webkit-datetime-edit-hour-field]:focus:bg-atl-frame [&::-webkit-datetime-edit-hour-field]:focus:text-atl-on",
    "[&::-webkit-datetime-edit-minute-field]:focus:bg-atl-frame [&::-webkit-datetime-edit-minute-field]:focus:text-atl-on",
    "[&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:opacity-60",
    "[&::-webkit-calendar-picker-indicator]:active:opacity-100",
);

/**
 * A native date or time input in the frame of an `Input`
 */
const DateControl = React.forwardRef(function DateControl(
    props: DateControlProps,
    ref: React.ForwardedRef<HTMLInputElement>,
) {
    const { className, ...other } = props;

    return (
        <span data-slot={"control"} className={clsx(className, "block w-full")}>
            <Cut size={"sm"} line={CONTROL_LINE} fill={"bg-atl-void"}>
                <Headless.Input
                    ref={ref}
                    {...other}
                    className={clsx(
                        NATIVE,
                        "text-atl-ink block min-h-11 w-full appearance-none bg-transparent px-3 py-2.5 text-base/6 outline-none sm:min-h-9 sm:py-1.5 sm:text-sm/6",
                    )}
                />
            </Cut>
        </span>
    );
});

/**
 * A date input, its value a `YYYY-MM-DD` string, empty while no date is set
 *
 * It is the browser's own control in the dark colour scheme, so phones open their native date picker.
 * Framed like an `Input`, 44px tall and 16px text below `sm`.
 */
export const DateInput = React.forwardRef(function DateInput(
    props: DateInputProps,
    ref: React.ForwardedRef<HTMLInputElement>,
) {
    return <DateControl ref={ref} {...props} type={"date"} />;
});

/**
 * A time input, its value a `HH:MM` string (`HH:MM:SS` with a `step` below 60), empty while no time is set
 *
 * Phones open their native time picker, see {@link DateInput}.
 */
export const TimeInput = React.forwardRef(function TimeInput(
    props: DateInputProps,
    ref: React.ForwardedRef<HTMLInputElement>,
) {
    return <DateControl ref={ref} {...props} type={"time"} />;
});

/**
 * A date and time input, its value a local `YYYY-MM-DDTHH:MM` string without a time zone
 *
 * Phones open their native picker, see {@link DateInput}. Convert the value to a timestamp in the
 * user's time zone before sending it.
 */
export const DateTimeInput = React.forwardRef(function DateTimeInput(
    props: DateInputProps,
    ref: React.ForwardedRef<HTMLInputElement>,
) {
    return <DateControl ref={ref} {...props} type={"datetime-local"} />;
});
