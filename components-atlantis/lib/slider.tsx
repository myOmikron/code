import React from "react";
import clsx from "clsx";
import * as Headless from "@headlessui/react";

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
    /** How many bars the track has, `20` by default */
    segments?: number;
    /** Refuse interaction */
    disabled?: boolean;
    /** Name of the input for native form submission */
    name?: string;
    /** Label for assistive technology when no `Label` names the slider */
    "aria-label"?: string;
    /** The value as read out by assistive technology, `21.5 °C` instead of `21.5` */
    "aria-valuetext"?: string;
    /** Additional classes */
    className?: string;
};

/**
 * Set a level, a dimmer or a thermostat: a track of bars like {@link Meter}, lit up to a square thumb
 *
 * A native range input lies invisibly on top, so arrow keys, Page Up/Down, Home and End work and a
 * `Label` in the same `Field` names it. Its thumb is 44px wide and the slider 44px tall on small
 * screens, the visible track runs between the centres the thumb can reach.
 */
export function Slider(props: SliderProps) {
    const { min = 0, max = 100, step = 1, segments = 20 } = props;
    const [own, setOwn] = React.useState(props.defaultValue ?? min);
    const value = props.value ?? own;
    const fraction = max > min ? (Math.min(Math.max(value, min), max) - min) / (max - min) : 0;
    const lit = Math.round(fraction * segments);

    return (
        <span data-slot={"control"} className={clsx(props.className, "group/slider relative block h-11 w-full sm:h-8")}>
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
                aria-hidden={"true"}
                className={
                    "absolute inset-x-[1.375rem] inset-y-0 group-has-[[data-disabled]]/slider:opacity-40 sm:inset-x-4"
                }
            >
                <span className={"absolute inset-x-0 top-1/2 flex h-3 -translate-y-1/2 gap-[3px]"}>
                    {Array.from({ length: segments }, (_, i) => (
                        <span
                            key={i}
                            className={clsx(
                                "flex-1",
                                i < lit ? "bg-atl-frame shadow-[0_0_4px_#3f9ea3]" : "bg-atl-frame-deep",
                            )}
                        />
                    ))}
                </span>
                <span
                    style={{ left: `${fraction * 100}%` }}
                    className={clsx(
                        "bg-atl-cyan absolute top-1/2 h-8 w-3.5 -translate-x-1/2 -translate-y-1/2 shadow-[0_0_8px_rgb(159_243_240/0.8)] transition-colors duration-150 sm:h-6",
                        "outline-atl-cyan group-has-[:active]/slider:bg-atl-ink group-has-[[data-hover]]/slider:bg-atl-ink outline-offset-2 group-has-[[data-focus]]/slider:outline-1",
                    )}
                />
            </span>
        </span>
    );
}
