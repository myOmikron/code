import * as Headless from "@headlessui/react";
import clsx from "clsx";
import React from "react";

/**
 * The properties for {@link Slider}
 */
export type SliderProps = {
    /** The current value */
    value?: number;
    /** The value at first when the slider is uncontrolled */
    defaultValue?: number;
    /** Called with the new value while the thumb moves */
    onChange?: (value: number) => void;
    /** The lowest value, `0` by default */
    min?: number;
    /** The highest value, `100` by default */
    max?: number;
    /** The distance between two values, `1` by default */
    step?: number;
    /** How many bars the track of the Atlantis look has, `20` by default; the Catalyst track is one line */
    segments?: number;
    /** Refuse interaction */
    disabled?: boolean;
    /** Name of the input for native form submission */
    name?: string;
    /** Label for assistive technology when no `Label` names the slider */
    "aria-label"?: string;
    /** The value as read out by assistive technology, `21.5 °C` instead of `21.5` */
    "aria-valuetext"?: string;
    /** Additional CSS classes */
    className?: string;
};

/**
 * Set a level, a dimmer or a thermostat: a rounded track filled up to a round thumb
 *
 * A native range input lies invisibly on top, so arrow keys, Page Up/Down, Home and End work and a
 * `Label` in the same `Field` names it. The slider is 44px tall on small screens.
 *
 * @example
 * ```tsx
 * <Field>
 *   <Label>Brightness</Label>
 *   <Slider value={level} onChange={setLevel} aria-valuetext={`${level} %`} />
 * </Field>
 * ```
 */
export function Slider(props: SliderProps) {
    const { min = 0, max = 100, step = 1 } = props;
    const [own, setOwn] = React.useState(props.defaultValue ?? min);
    const value = props.value ?? own;
    const fraction = max > min ? (Math.min(Math.max(value, min), max) - min) / (max - min) : 0;

    return (
        <span data-slot="control" className={clsx(props.className, "group/slider relative block h-11 w-full sm:h-8")}>
            <Headless.Input
                type={"range"}
                min={min}
                max={max}
                step={step}
                value={value}
                disabled={props.disabled}
                name={props.name}
                aria-label={props["aria-label"]}
                aria-valuetext={props["aria-valuetext"]}
                onChange={(event) => {
                    const next = event.currentTarget.valueAsNumber;
                    setOwn(next);
                    props.onChange?.(next);
                }}
                className={clsx(
                    "absolute inset-0 z-10 m-0 size-full cursor-pointer appearance-none bg-transparent opacity-0",
                    "data-disabled:cursor-default",
                    "[&::-webkit-slider-thumb]:size-11 [&::-webkit-slider-thumb]:appearance-none sm:[&::-webkit-slider-thumb]:size-8",
                    "[&::-moz-range-thumb]:size-11 [&::-moz-range-thumb]:border-0 sm:[&::-moz-range-thumb]:size-8",
                )}
            />
            <span
                aria-hidden="true"
                className="absolute inset-x-[1.375rem] inset-y-0 group-has-[[data-disabled]]/slider:opacity-50 sm:inset-x-4"
            >
                <span className="absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-zinc-200 dark:bg-white/10">
                    <span
                        style={{ width: `${fraction * 100}%` }}
                        className="absolute inset-y-0 left-0 rounded-full bg-zinc-900 dark:bg-zinc-400"
                    />
                </span>
                <span
                    style={{ left: `${fraction * 100}%` }}
                    className={clsx(
                        "absolute top-1/2 size-5 -translate-x-1/2 -translate-y-1/2 rounded-full sm:size-4",
                        "bg-white shadow-sm ring-1 ring-zinc-950/15 dark:bg-zinc-100 dark:ring-white/20",
                        "group-has-[[data-hover]]/slider:ring-zinc-950/30 dark:group-has-[[data-hover]]/slider:ring-white/40",
                        "outline-offset-2 outline-blue-500 group-has-[[data-focus]]/slider:outline-2 dark:outline-blue-500",
                    )}
                />
            </span>
        </span>
    );
}
