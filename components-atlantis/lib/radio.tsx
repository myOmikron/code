import React from "react";
import clsx from "clsx";
import * as Headless from "@headlessui/react";

/**
 * The properties for {@link RadioGroup}
 */
export type RadioGroupProps<T> = {
    /** Additional classes */
    className?: string;
    /** The {@link RadioField}s */
    children?: React.ReactNode;
} & Omit<Headless.RadioGroupProps<"div", T>, "as" | "className" | "children">;

/**
 * Stacks {@link RadioField}s of which one can be selected, generic over the value
 *
 * Below `sm` the rows are 44px apart, so the controls' touch targets do not overlap.
 *
 * @example
 * ```tsx
 * <RadioGroup value={repeat} onChange={setRepeat}>
 *   <RadioField>
 *     <Radio value={"once"} />
 *     <Label>Once</Label>
 *   </RadioField>
 *   <RadioField>
 *     <Radio value={"daily"} />
 *     <Label>Daily</Label>
 *   </RadioField>
 * </RadioGroup>
 * ```
 */
export function RadioGroup<T>(props: RadioGroupProps<T>) {
    const { className, ...other } = props;

    return (
        <Headless.RadioGroup
            data-slot={"control"}
            {...other}
            className={clsx(className, "space-y-5 sm:space-y-3", "has-data-[slot=description]:space-y-6")}
        />
    );
}

/**
 * The properties for {@link RadioField}
 */
export type RadioFieldProps = {
    /** Additional classes */
    className?: string;
    /** The {@link Radio}, its `Label` and optionally a `Description` */
    children?: React.ReactNode;
} & Omit<Headless.FieldProps, "as" | "className" | "children">;

/**
 * Lays out a {@link Radio} on the left of its label and description, tapping the label selects it
 */
export function RadioField(props: RadioFieldProps) {
    const { className, ...other } = props;

    return (
        <Headless.Field
            data-slot={"field"}
            {...other}
            className={clsx(
                className,
                "grid grid-cols-[1rem_1fr] items-center gap-x-4 gap-y-1",
                "*:data-[slot=control]:col-start-1 *:data-[slot=control]:row-start-1 *:data-[slot=control]:justify-self-center",
                "*:data-[slot=label]:col-start-2 *:data-[slot=label]:row-start-1 *:data-[slot=label]:justify-self-start",
                "*:data-[slot=description]:col-start-2 *:data-[slot=description]:row-start-2",
            )}
        />
    );
}

/**
 * The properties for {@link Radio}
 */
export type RadioProps = {
    /** Additional classes */
    className?: string;
} & Omit<Headless.RadioProps, "as" | "className" | "children">;

/**
 * A radio button: a square slot whose core lights cyan once selected, inside a {@link RadioField}
 *
 * Its touch target reaches 14px past the slot on every side, 44px in all.
 */
export function Radio(props: RadioProps) {
    const { className, ...other } = props;

    return (
        <Headless.Radio
            data-slot={"control"}
            {...other}
            className={clsx(
                className,
                "group border-atl-line bg-atl-void relative inline-flex size-4 shrink-0 cursor-pointer items-center justify-center border outline-none after:absolute after:-inset-3.5",
                "data-hover:border-atl-frame data-checked:border-atl-frame data-checked:bg-atl-wash-high",
                "data-active:border-atl-cyan data-focus:outline-atl-cyan data-focus:outline-1 data-focus:outline-offset-2",
                "data-disabled:cursor-default data-disabled:opacity-40",
            )}
        >
            <span
                aria-hidden={"true"}
                className={clsx(
                    "size-2 scale-0 transition duration-150",
                    "group-data-checked:bg-atl-cyan group-data-checked:scale-100 group-data-checked:shadow-[0_0_6px_rgb(159_243_240/0.8)]",
                )}
            />
        </Headless.Radio>
    );
}
