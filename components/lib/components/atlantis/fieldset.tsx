import React from "react";
import clsx from "clsx";
import * as Headless from "@headlessui/react";
import { splitHorizontalField } from "../base/fieldset.tsx";
import { LABEL } from "./shape.ts";

/**
 * The properties for {@link Fieldset}
 */
export type FieldsetProps = {
    /** Additional classes */
    className?: string;
} & Omit<Headless.FieldsetProps, "as" | "className">;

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
} & Omit<Headless.LegendProps, "as" | "className">;

/**
 * The title of a {@link Fieldset}
 */
export function Legend(props: LegendProps) {
    const { className, ...other } = props;
    return (
        <Headless.Legend
            data-slot={"legend"}
            {...other}
            className={clsx(className, LABEL, "text-atl-ink data-disabled:opacity-50")}
        />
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
} & Omit<Headless.FieldProps, "as" | "className">;

/** The spacing between label, description, control and error message inside a field */
const FIELD_SPACING = clsx(
    "[&>[data-slot=label]+[data-slot=control]]:mt-2",
    "[&>[data-slot=label]+[data-slot=description]]:mt-1",
    "[&>[data-slot=description]+[data-slot=control]]:mt-2",
    "[&>[data-slot=control]+[data-slot=description]]:mt-2",
    "[&>[data-slot=control]+[data-slot=error]]:mt-2",
);

/**
 * One field: ties its {@link Label}, {@link Description} and {@link ErrorMessage} to the control
 */
export function Field(props: FieldProps) {
    const { className, ...other } = props;
    return <Headless.Field {...other} className={clsx(className, FIELD_SPACING)} />;
}

/**
 * The properties for {@link HorizontalField}
 */
export type HorizontalFieldProps = {
    /** Additional classes */
    className?: string;
    /** The field content, split by a `HorizontalFieldDivider` */
    children?: React.ReactNode;
} & Omit<Headless.FieldProps, "as" | "className" | "children">;

/**
 * A field in two columns from `lg` on: label and description on the left, the control on the right
 *
 * A `HorizontalFieldDivider` among the children separates the halves; below `lg` they stack.
 */
export function HorizontalField(props: HorizontalFieldProps) {
    const { className, children, ...other } = props;
    const [left, right] = splitHorizontalField(children);

    return (
        <Headless.Field
            {...other}
            className={clsx(className, "grid grid-cols-1 gap-x-12 max-lg:gap-y-2 lg:grid-cols-[2fr_3fr]")}
        >
            <div className={FIELD_SPACING}>{left}</div>
            <div className={"[&>[data-slot=control]+[data-slot=error]]:mt-2"}>{right}</div>
        </Headless.Field>
    );
}

/**
 * The properties for {@link Label}
 */
export type LabelProps = {
    /** Additional classes */
    className?: string;
} & Omit<Headless.LabelProps, "className">;

/**
 * The label of a {@link Field}
 */
export function Label(props: LabelProps) {
    const { className, ...other } = props;
    return (
        <Headless.Label
            data-slot={"label"}
            {...other}
            className={clsx(className, LABEL, "text-atl-mute select-none data-disabled:opacity-50")}
        />
    );
}

/**
 * The label of a {@link Field} that has to be filled in, marked by a red asterisk
 */
export function RequiredLabel(props: LabelProps) {
    const { className, ...other } = props;
    return (
        <Headless.Label
            data-slot={"label"}
            {...other}
            className={clsx(
                className,
                LABEL,
                "text-atl-mute select-none data-disabled:opacity-50",
                "after:text-atl-alert after:ml-1 after:content-['*']",
            )}
        />
    );
}

/**
 * The properties for {@link Description} and {@link ErrorMessage}
 */
export type DescriptionProps = {
    /** Additional classes */
    className?: string;
} & Omit<Headless.DescriptionProps, "as" | "className">;

/**
 * A hint below a {@link Field}'s label or control
 */
export function Description(props: DescriptionProps) {
    const { className, ...other } = props;
    return (
        <Headless.Description
            data-slot={"description"}
            {...other}
            className={clsx(className, "text-atl-mute text-sm/6 data-disabled:opacity-50")}
        />
    );
}

/**
 * Why a {@link Field}'s value is refused
 *
 * Only inside a {@link Field}, standalone errors use {@link InlineError}.
 */
export function ErrorMessage(props: DescriptionProps) {
    const { className, ...other } = props;
    return (
        <Headless.Description
            data-slot={"error"}
            {...other}
            className={clsx(className, "text-atl-alert text-sm/6 data-disabled:opacity-50")}
        />
    );
}

/**
 * Standalone error text, styled like {@link ErrorMessage} but usable outside a {@link Field}
 */
export function InlineError(props: React.ComponentPropsWithoutRef<"p">) {
    const { className, ...other } = props;
    return <p role={"alert"} {...other} className={clsx(className, "text-atl-alert text-sm/6")} />;
}
