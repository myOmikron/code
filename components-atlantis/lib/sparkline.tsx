import clsx from "clsx";

/**
 * A range of a {@link Sparkline}'s values to mark, open at the end that is left out
 */
export type SparklineBand = {
    /** The lower end, the bottom of the chart if left out */
    from?: number;
    /** The upper end, the top of the chart if left out */
    to?: number;
    /** `warm` for a warning, `alert` for values that are out of bounds */
    tone: "warm" | "alert";
};

/**
 * The properties for {@link Sparkline}
 */
export type SparklineProps = {
    /** The values from oldest to newest, `null` where nothing was measured leaves a gap */
    values: ReadonlyArray<number | null>;
    /** The value at the bottom edge, the lowest value by default */
    min?: number;
    /** The value at the top edge, the highest value by default */
    max?: number;
    /** Ranges to mark behind the line, for warning and alert thresholds */
    bands?: ReadonlyArray<SparklineBand>;
    /** What the chart shows for assistive technology, `Temperatur der letzten 24 h, 19.8 bis 21.4 °C` */
    "aria-label": string;
    /** Additional classes, the chart takes its size from them, `h-8 w-full` by default */
    className?: string;
};

const BAND_TONES = {
    warm: { fill: "fill-atl-warm/12", edge: "stroke-atl-warm/70" },
    alert: { fill: "fill-atl-alert/14", edge: "stroke-atl-alert/70" },
};

/**
 * The history of a value as a small line chart: a teal line with square joins, the newest value as
 * a cyan square at its end, thresholds as bands behind it
 */
export function Sparkline(props: SparklineProps) {
    const measured = props.values.filter((value) => value !== null);
    let low = props.min ?? (measured.length > 0 ? Math.min(...measured) : 0);
    let high = props.max ?? (measured.length > 0 ? Math.max(...measured) : 1);
    if (!(high > low)) {
        low -= 1;
        high += 1;
    }

    const last = props.values.length - 1;
    /**
     * @param i The index of a value
     * @returns Its horizontal position
     */
    const x = (i: number) => (last > 0 ? (i / last) * 100 : 100);
    /**
     * @param value A value
     * @returns Its vertical position, clamped to the chart
     */
    const y = (value: number) => 100 - ((Math.min(Math.max(value, low), high) - low) / (high - low)) * 100;

    const path = props.values
        .map((value, i) => {
            if (value === null) return "";
            const start = i === 0 || props.values[i - 1] === null;
            const point = `${x(i)} ${y(value)}`;
            const alone = start && (i === last || props.values[i + 1] === null);
            return start ? `M${point}${alone ? "l0 0" : ""}` : `L${point}`;
        })
        .join("");
    const newest = props.values[last];

    return (
        <svg
            role={"img"}
            aria-label={props["aria-label"]}
            viewBox={"0 0 100 100"}
            preserveAspectRatio={"none"}
            className={clsx(props.className ?? "h-8 w-full", "block shrink-0 overflow-visible")}
        >
            {props.bands?.map((band, i) => {
                const top = y(band.to ?? high);
                const bottom = y(band.from ?? low);
                const edges = [band.to, band.from].filter(
                    (edge): edge is number => edge !== undefined && edge > low && edge < high,
                );
                return (
                    <g key={i} className={BAND_TONES[band.tone].edge}>
                        <rect
                            x={0}
                            y={top}
                            width={100}
                            height={Math.max(bottom - top, 0)}
                            className={BAND_TONES[band.tone].fill}
                        />
                        {edges.map((edge) => (
                            <path
                                key={edge}
                                d={`M0 ${y(edge)}H100`}
                                strokeWidth={1}
                                strokeDasharray={"3 3"}
                                vectorEffect={"non-scaling-stroke"}
                            />
                        ))}
                    </g>
                );
            })}
            <path
                d={path}
                fill={"none"}
                strokeWidth={1.5}
                strokeLinejoin={"miter"}
                strokeLinecap={"square"}
                vectorEffect={"non-scaling-stroke"}
                className={"stroke-atl-frame"}
            />
            {newest !== null && newest !== undefined && (
                <path
                    d={`M${x(last)} ${y(newest)}l0 0`}
                    strokeWidth={4}
                    strokeLinecap={"square"}
                    vectorEffect={"non-scaling-stroke"}
                    className={"stroke-atl-cyan"}
                />
            )}
        </svg>
    );
}
