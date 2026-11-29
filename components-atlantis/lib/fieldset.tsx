import React from "react";
import clsx from "clsx";
import * as Headless from "@headlessui/react";
import { LABEL } from "./shape.ts";

/**
 * The properties for {@link Fieldset}
 */
export type FieldsetProps = {
    /** Additional classes */
    className?: string;
    /** The fields */
    children?: React.ReactNode;
} & Omit<Headless.FieldsetProps, "className" | "children">;

/**
 * A group of fields that belong together, disabling it disables all of them
 */
export function Fieldset(props: FieldsetProps) {
    const { className, ...other } = props;
    return (
        <Headless.Fieldset
            {...other}
            className={clsx(className, "*:data-[slot=text]:mt-1 [&>*+[data-slot=control]]:mt-6")}
        />
    );
}

/**
 * The properties for {@link Legend}
 */
export type LegendProps = {
    /** Additional classes */
    className?: string;
    /** The legend */
    children?: React.ReactNode;
};

/**
 * The title of a {@link Fieldset}
 */
export function Legend(props: LegendProps) {
    return (
        <Headless.Legend
            data-slot={"legend"}
            className={clsx(props.className, LABEL, "text-atl-ink data-disabled:opacity-50")}
        >
            {props.children}
        </Headless.Legend>
    );
}

/**
 * Stacks the fields of a {@link Fieldset}
 */
export function FieldGroup(props: React.ComponentPropsWithoutRef<"div">) {
    const { className, ...other } = props;
    return <div data-slot={"control"} {...other} className={clsx(className, "space-y-5")} />;
}

/**
 * The properties for {@link Field}
 */
export type FieldProps = {
    /** Additional classes */
    className?: string;
    /** Label, control, description and error message */
    children?: React.ReactNode;
} & Omit<Headless.FieldProps, "className" | "children">;

/**
 * One field: ties its {@link Label}, {@link Description} and {@link ErrorMessage} to the control
 */
export function Field(props: FieldProps) {
    const { className, ...other } = props;
    return (
        <Headless.Field
            {...other}
            className={clsx(
                className,
                "[&>[data-slot=label]+[data-slot=control]]:mt-2",
                "[&>[data-slot=label]+[data-slot=description]]:mt-1",
                "[&>[data-slot=description]+[data-slot=control]]:mt-2",
                "[&>[data-slot=control]+[data-slot=description]]:mt-2",
                "[&>[data-slot=control]+[data-slot=error]]:mt-2",
            )}
        />
    );
}

/**
 * The properties for {@link Label}
 */
export type LabelProps = {
    /** Additional classes */
    className?: string;
    /** The label */
    children?: React.ReactNode;
};

/**
 * The label of a {@link Field}
 */
export function Label(props: LabelProps) {
    return (
        <Headless.Label
            data-slot={"label"}
            className={clsx(props.className, LABEL, "text-atl-mute select-none data-disabled:opacity-50")}
        >
            {props.children}
        </Headless.Label>
    );
}

/**
 * A hint below a {@link Field}'s label or control
 */
export function Description(props: LabelProps) {
    return (
        <Headless.Description
            data-slot={"description"}
            className={clsx(props.className, "text-atl-mute text-sm/6 data-disabled:opacity-50")}
        >
            {props.children}
        </Headless.Description>
    );
}

/**
 * Why a {@link Field}'s value is refused
 *
 * Only inside a {@link Field}, standalone errors use {@link InlineError}.
 */
export function ErrorMessage(props: LabelProps) {
    return (
        <Headless.Description
            data-slot={"error"}
            className={clsx(props.className, "text-atl-alert text-sm/6 data-disabled:opacity-50")}
        >
            {props.children}
        </Headless.Description>
    );
}

/**
 * Standalone error text, styled like {@link ErrorMessage} but usable outside a {@link Field}
 */
export function InlineError(props: React.ComponentPropsWithoutRef<"p">) {
    const { className, ...other } = props;
    return <p role={"alert"} {...other} className={clsx(className, "text-atl-alert text-sm/6")} />;
}
