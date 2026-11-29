import React from "react";
import clsx from "clsx";
import * as Headless from "@headlessui/react";
import { FOCUS } from "./shape.ts";

/**
 * The properties for {@link Checkbox}
 */
export type CheckboxProps = {
    /** Additional classes */
    className?: string;
} & Omit<Headless.CheckboxProps, "as" | "className" | "children">;

/**
 * A square box in a thin teal frame that fills teal when checked, a dash when indeterminate
 *
 * Its touch target reaches 12px past the box on every side.
 */
export function Checkbox(props: CheckboxProps) {
    const { className, ...other } = props;

    return (
        <Headless.Checkbox
            data-slot={"control"}
            {...other}
            className={clsx(
                className,
                FOCUS,
                "group border-atl-line bg-atl-void relative inline-flex size-5 shrink-0 cursor-pointer items-center justify-center border transition duration-150 after:absolute after:-inset-3 sm:size-4",
                "data-hover:border-atl-frame data-active:bg-atl-wash-high",
                "data-checked:border-atl-frame data-checked:bg-atl-frame data-indeterminate:border-atl-frame data-indeterminate:bg-atl-frame",
                "data-checked:shadow-[0_0_8px_rgb(63_158_163/0.6)] data-indeterminate:shadow-[0_0_8px_rgb(63_158_163/0.6)]",
                "data-invalid:border-atl-alert data-disabled:cursor-default data-disabled:opacity-40",
            )}
        >
            <svg
                aria-hidden={"true"}
                viewBox={"0 0 14 14"}
                fill={"none"}
                className={
                    "stroke-atl-on size-4 opacity-0 group-data-checked:opacity-100 group-data-indeterminate:opacity-100 sm:size-3.5"
                }
            >
                <path
                    className={"group-data-indeterminate:hidden"}
                    d={"M3 7.5L6 10.5L11 3.5"}
                    strokeWidth={2}
                    strokeLinecap={"square"}
                />
                <path
                    className={"hidden group-data-indeterminate:block"}
                    d={"M3 7H11"}
                    strokeWidth={2}
                    strokeLinecap={"square"}
                />
            </svg>
        </Headless.Checkbox>
    );
}

/**
 * The properties for {@link CheckboxField}
 */
export type CheckboxFieldProps = {
    /** Additional classes */
    className?: string;
    /** The {@link Checkbox}, its `Label` and optionally a `Description` */
    children?: React.ReactNode;
} & Omit<Headless.FieldProps, "as" | "className" | "children">;

/**
 * Lays out a {@link Checkbox} on the left of its label, the description below the label
 *
 * Tapping the label toggles the checkbox, so the whole line is a target.
 */
export function CheckboxField(props: CheckboxFieldProps) {
    const { className, ...other } = props;

    return (
        <Headless.Field
            data-slot={"field"}
            {...other}
            className={clsx(
                className,
                "grid grid-cols-[1.25rem_1fr] items-center gap-x-4 gap-y-1 sm:grid-cols-[1rem_1fr]",
                "*:data-[slot=control]:col-start-1 *:data-[slot=control]:row-start-1 *:data-[slot=control]:justify-self-center",
                "*:data-[slot=label]:col-start-2 *:data-[slot=label]:row-start-1 *:data-[slot=label]:cursor-pointer *:data-[slot=label]:py-1.5 sm:*:data-[slot=label]:py-0",
                "*:data-[slot=description]:col-start-2 *:data-[slot=description]:row-start-2",
            )}
        />
    );
}

/**
 * Stacks several {@link CheckboxField}s, further apart when they carry descriptions
 */
export function CheckboxGroup(props: React.ComponentPropsWithoutRef<"div">) {
    const { className, ...other } = props;

    return (
        <div
            data-slot={"control"}
            {...other}
            className={clsx(className, "space-y-3 has-data-[slot=description]:space-y-5")}
        />
    );
}
