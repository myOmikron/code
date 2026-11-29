import React from "react";
import clsx from "clsx";
import * as Headless from "@headlessui/react";
import { CUT, CUT_INNER, LABEL } from "./shape.ts";

/**
 * The properties for {@link RadioTileGroup}
 */
export type RadioTileGroupProps<T> = {
    /** The selected value, `null` while none is */
    value: T | null;
    /** Called with the newly selected value */
    onChange: (value: T) => void;
    /** Name of the hidden input for native form submission */
    name?: string;
    /** The tiles can't be selected right now */
    disabled?: boolean;
    /** Label for assistive technology when no `Label` names the group */
    "aria-label"?: string;
    /** Additional classes */
    className?: string;
    /** The {@link RadioTile}s */
    children?: React.ReactNode;
};

/**
 * A grid of {@link RadioTile}s of which one can be selected, two columns on phones
 *
 * @example
 * ```tsx
 * <RadioTileGroup value={repeat} onChange={setRepeat}>
 *   <RadioTile value={"once"} icon={<BellIcon />} label={"Once"} />
 *   <RadioTile value={"daily"} icon={<SunIcon />} label={"Daily"} />
 * </RadioTileGroup>
 * ```
 */
export function RadioTileGroup<T>(props: RadioTileGroupProps<T>) {
    return (
        <Headless.RadioGroup
            data-slot={"control"}
            value={props.value as T}
            onChange={props.onChange}
            name={props.name}
            disabled={props.disabled}
            aria-label={props["aria-label"]}
            className={clsx(
                props.className,
                "grid grid-cols-2 gap-3 sm:grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))]",
            )}
        >
            {props.children}
        </Headless.RadioGroup>
    );
}

/**
 * The properties for {@link RadioTile}
 */
export type RadioTileProps<T> = {
    /** The value selecting this tile yields */
    value: T;
    /** What the tile stands for */
    label: React.ReactNode;
    /** An icon drawn in the current text colour, 28px; without one the tile shows only its label */
    icon?: React.ReactNode;
    /** This tile can't be selected right now */
    disabled?: boolean;
};

/**
 * A large radio button with the chamfered corner, an icon above its label; selected it fills teal
 *
 * Place it in a {@link RadioTileGroup}. Focus lights the frame cyan, an outline would be cut off by
 * the chamfer.
 */
export function RadioTile<T>(props: RadioTileProps<T>) {
    return (
        <Headless.Field disabled={props.disabled}>
            <Headless.Radio
                value={props.value}
                className={clsx(
                    CUT.md,
                    "group bg-atl-edge flex h-full w-full cursor-pointer p-px outline-none",
                    "data-hover:bg-atl-frame data-checked:bg-atl-frame data-focus:bg-atl-cyan",
                    "data-disabled:cursor-default data-disabled:opacity-40",
                )}
            >
                <span
                    className={clsx(
                        CUT_INNER.md,
                        "bg-atl-tile text-atl-mute flex min-h-24 grow flex-col items-center justify-center gap-2.5 px-3 pt-4 pb-3 text-center transition-colors duration-150",
                        "group-data-hover:text-atl-ink group-data-active:bg-atl-wash-high group-data-active:text-atl-ink",
                        "group-data-checked:bg-atl-frame group-data-checked:text-atl-on group-data-checked:group-data-active:bg-atl-cyan",
                    )}
                >
                    {props.icon && (
                        <span aria-hidden={"true"} className={"flex size-7 items-center justify-center *:size-7"}>
                            {props.icon}
                        </span>
                    )}
                    <Headless.Label passive={true} className={clsx(LABEL, "text-balance")}>
                        {props.label}
                    </Headless.Label>
                </span>
            </Headless.Radio>
        </Headless.Field>
    );
}
