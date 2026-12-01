import * as Headless from "@headlessui/react";
import clsx from "clsx";
import type React from "react";

/**
 * The properties for {@link SegmentedControl}
 */
export type SegmentedControlProps<T> = {
    /** The selected value */
    value?: T;
    /** The value selected first when the control is uncontrolled */
    defaultValue?: T;
    /** Called with the newly selected value */
    onChange?: (value: T) => void;
    /** Label for assistive technology when no `Label` names the control */
    "aria-label"?: string;
    /** Refuse interaction */
    disabled?: boolean;
    /** Name of the hidden input for native form submission */
    name?: string;
    /** Additional CSS classes */
    className?: string;
    /** The {@link Segment}s */
    children?: React.ReactNode;
};

/**
 * Pick one of a few values side by side, like Off / Auto / On, generic over the value
 *
 * The segments sit in one rounded tray, the selected one raised. Arrow keys move the selection.
 * On small screens the segments are 44px tall.
 *
 * @example
 * ```tsx
 * <SegmentedControl value={mode} onChange={setMode} aria-label={t("accessibility.mode")}>
 *   <Segment value={"off"}>{t("label.off")}</Segment>
 *   <Segment value={"auto"}>{t("label.auto")}</Segment>
 *   <Segment value={"on"}>{t("label.on")}</Segment>
 * </SegmentedControl>
 * ```
 */
export function SegmentedControl<T>(props: SegmentedControlProps<T>) {
    return (
        <Headless.RadioGroup
            data-slot="control"
            value={props.value}
            defaultValue={props.defaultValue}
            onChange={props.onChange}
            disabled={props.disabled}
            name={props.name}
            aria-label={props["aria-label"]}
            className={clsx(
                props.className,
                "flex gap-0.5 rounded-lg bg-zinc-950/5 p-0.5 dark:bg-white/5",
                "data-disabled:opacity-50",
            )}
        >
            {props.children}
        </Headless.RadioGroup>
    );
}

/**
 * The properties for {@link Segment}
 */
export type SegmentProps<T> = {
    /** The value this segment selects */
    value: T;
    /** Refuse this segment alone */
    disabled?: boolean;
    /** Additional CSS classes */
    className?: string;
    /** The label, an icon in it carries `data-slot="icon"` */
    children?: React.ReactNode;
};

/**
 * One choice of a {@link SegmentedControl}
 */
export function Segment<T>(props: SegmentProps<T>) {
    return (
        <Headless.Radio
            value={props.value}
            disabled={props.disabled}
            className={clsx(
                props.className,
                "flex min-h-11 flex-1 cursor-pointer items-center justify-center gap-2 rounded-md px-3 py-1 text-base/6 font-medium whitespace-nowrap transition select-none sm:min-h-8 sm:text-sm/6",
                "text-zinc-500 data-hover:text-zinc-950 dark:text-zinc-400 dark:data-hover:text-white",
                "data-checked:bg-white data-checked:text-zinc-950 data-checked:shadow-sm data-checked:ring-1 data-checked:ring-zinc-950/10",
                "dark:data-checked:bg-white/10 dark:data-checked:text-white dark:data-checked:ring-white/10",
                "focus:outline-hidden data-focus:outline-2 data-focus:outline-offset-2 data-focus:outline-blue-500",
                "data-disabled:cursor-default data-disabled:opacity-50",
                "*:data-[slot=icon]:size-4 *:data-[slot=icon]:shrink-0",
            )}
        >
            {props.children}
        </Headless.Radio>
    );
}
