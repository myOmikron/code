import React from "react";
import clsx from "clsx";
import * as Headless from "@headlessui/react";
import { CUT, CUT_INNER } from "./shape.ts";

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
    /** Additional classes */
    className?: string;
    /** The {@link Segment}s */
    children?: React.ReactNode;
};

/**
 * Pick one of a few values side by side, like Aus / Auto / An, generic over the value
 *
 * The segments sit in one teal frame with the chamfer in its outer bottom right corner, the
 * selected one filled teal. Arrow keys move the selection, the frame lights cyan on focus. On
 * small screens the segments are 44px tall.
 */
export function SegmentedControl<T>(props: SegmentedControlProps<T>) {
    return (
        <Headless.RadioGroup
            data-slot={"control"}
            value={props.value}
            defaultValue={props.defaultValue}
            onChange={props.onChange}
            disabled={props.disabled}
            name={props.name}
            aria-label={props["aria-label"]}
            className={clsx(
                props.className,
                CUT.sm,
                "bg-atl-line has-data-focus:bg-atl-cyan flex p-px",
                "data-disabled:opacity-40",
            )}
        >
            <div className={clsx(CUT_INNER.sm, "flex grow gap-px")}>{props.children}</div>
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
    /** Additional classes */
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
                "bg-atl-void text-atl-mute flex min-h-11 flex-1 cursor-pointer items-center justify-center gap-2 px-3 py-1.5 text-sm/5 tracking-wider whitespace-nowrap uppercase transition duration-150 outline-none select-none sm:min-h-8",
                "data-hover:bg-atl-wash data-hover:text-atl-ink data-active:bg-atl-wash-high data-active:text-atl-ink",
                "data-checked:bg-atl-frame data-checked:text-atl-on data-checked:data-active:bg-atl-cyan",
                "data-disabled:cursor-default data-disabled:opacity-40",
                "*:data-[slot=icon]:size-4 *:data-[slot=icon]:shrink-0",
            )}
        >
            {props.children}
        </Headless.Radio>
    );
}
