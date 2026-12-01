import type * as Headless from "@headlessui/react";
import React from "react";
import { Input } from "./input.tsx";

/**
 * The properties for {@link DateInput}, {@link TimeInput} and {@link DateTimeInput}
 */
export type DateInputProps = {
    /** Additional CSS classes */
    className?: string;
} & Omit<Headless.InputProps, "as" | "className" | "type">;

/**
 * A date input, its value a `YYYY-MM-DD` string, empty while no date is set
 *
 * It is the browser's own control, so phones open their native date picker.
 *
 * @example
 * ```tsx
 * <Field>
 *   <Label>Due</Label>
 *   <DateInput value={due} onChange={(event) => setDue(event.target.value)} />
 * </Field>
 * ```
 */
export const DateInput = React.forwardRef(function DateInput(
    props: DateInputProps,
    ref: React.ForwardedRef<HTMLInputElement>,
) {
    return <Input ref={ref} {...props} type={"date"} />;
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
    return <Input ref={ref} {...props} type={"time"} />;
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
    return <Input ref={ref} {...props} type={"datetime-local"} />;
});
