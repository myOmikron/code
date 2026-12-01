import React from "react";
import clsx from "clsx";
import * as Headless from "@headlessui/react";
import { FOCUS } from "./shape.ts";

/**
 * The properties for {@link Switch}
 */
export type SwitchProps = {
    /** Additional classes */
    className?: string;
} & Omit<Headless.SwitchProps, "className" | "children">;

/**
 * An on/off toggle: a square knob in a slot that fills teal when on
 *
 * Its touch target reaches 12px past the slot on every side.
 */
export function Switch(props: SwitchProps) {
    const { className, ...other } = props;

    return (
        <Headless.Switch
            data-slot={"control"}
            {...other}
            className={clsx(
                className,
                FOCUS,
                "group border-atl-line bg-atl-void relative inline-flex h-5 w-10 shrink-0 cursor-pointer items-center border p-0.5 transition duration-200 after:absolute after:-inset-3",
                "data-hover:border-atl-frame data-checked:border-atl-frame data-checked:bg-atl-wash-high",
                "data-disabled:cursor-default data-disabled:opacity-40",
            )}
        >
            <span
                aria-hidden={"true"}
                className={clsx(
                    "bg-atl-mute h-full w-4 translate-x-0 transition duration-200",
                    "group-data-checked:bg-atl-cyan group-data-checked:translate-x-[1.125rem] group-data-checked:shadow-[0_0_8px_rgb(159_243_240/0.8)]",
                )}
            />
        </Headless.Switch>
    );
}

/**
 * The properties for {@link SwitchField}
 */
export type SwitchFieldProps = {
    /** Additional classes */
    className?: string;
} & Omit<Headless.FieldProps, "as" | "className">;

/**
 * Lays out a {@link Switch} on the right of its label and description
 */
export function SwitchField(props: SwitchFieldProps) {
    const { className, ...other } = props;

    return (
        <Headless.Field
            data-slot={"field"}
            {...other}
            className={clsx(
                className,
                "grid grid-cols-[1fr_auto] items-center gap-x-8 gap-y-1",
                "*:data-[slot=control]:col-start-2 *:data-[slot=control]:row-start-1",
                "*:data-[slot=label]:col-start-1 *:data-[slot=label]:row-start-1",
                "*:data-[slot=description]:col-start-1 *:data-[slot=description]:row-start-2",
            )}
        />
    );
}

/**
 * Stacks several {@link SwitchField}s, further apart when they carry descriptions
 */
export function SwitchGroup(props: React.ComponentPropsWithoutRef<"div">) {
    const { className, ...other } = props;

    return (
        <div
            data-slot={"control"}
            {...other}
            className={clsx(className, "space-y-3 has-data-[slot=description]:space-y-5")}
        />
    );
}
