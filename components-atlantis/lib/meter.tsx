import clsx from "clsx";

/**
 * The properties for {@link Meter}
 */
export type MeterProps = {
    /** The current value */
    value: number;
    /** The value of a full meter, `100` by default */
    max?: number;
    /** How many bars the meter has, `20` by default */
    segments?: number;
    /** Stack the bars from the bottom up instead of left to right */
    vertical?: boolean;
    /** Label for assistive technology */
    "aria-label"?: string;
    /** Additional classes */
    className?: string;
};

/**
 * A level as a stack of bars, the lit ones glowing teal
 */
export function Meter(props: MeterProps) {
    const { value, max = 100, segments = 20 } = props;
    const lit = Math.round((Math.min(Math.max(value, 0), max) / max) * segments);

    return (
        <div
            role={"meter"}
            aria-valuenow={value}
            aria-valuemin={0}
            aria-valuemax={max}
            aria-label={props["aria-label"]}
            className={clsx(
                props.className,
                props.vertical ? "flex w-3.5 flex-col-reverse gap-[3px]" : "flex h-2.5 gap-[3px]",
            )}
        >
            {Array.from({ length: segments }, (_, i) => (
                <span
                    key={i}
                    className={clsx(
                        props.vertical ? "h-[5px]" : "flex-1",
                        i < lit ? "bg-atl-frame shadow-[0_0_4px_#3f9ea3]" : "bg-atl-frame-deep",
                    )}
                />
            ))}
        </div>
    );
}
