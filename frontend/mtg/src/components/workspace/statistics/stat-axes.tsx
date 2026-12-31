/** The properties for {@link StatScale} */
export type StatScaleProps = {
    /** The marks, from zero to the end of the axis */
    ticks: Array<number>;
    /** How a mark is written */
    format: (tick: number) => string;
};

/**
 * The lines across a drawing area with their values to its left, which it needs a margin for
 *
 * @returns the lines
 */
export function StatScale({ ticks, format }: StatScaleProps) {
    const top = ticks.at(-1) ?? 1;
    return ticks.map((tick) => (
        <div
            key={tick}
            aria-hidden={true}
            className={"pointer-events-none absolute inset-x-0 border-t border-zinc-950/10 dark:border-white/10"}
            style={{ bottom: `${(tick / top) * 100}%` }}
        >
            <span
                className={
                    "absolute top-0 right-full -translate-y-1/2 pr-2 text-[11px]/4 whitespace-nowrap text-zinc-500 tabular-nums dark:text-zinc-400"
                }
            >
                {format(tick)}
            </span>
        </div>
    ));
}

/** One label below a chart */
export type StatAxisLabel = {
    /** How far along it stands, between zero and one */
    at: number;
    /** What it says */
    text: string;
};

/** The properties for {@link StatAxis} */
export type StatAxisProps = {
    /** The labels, from left to right */
    labels: Array<StatAxisLabel>;
};

/**
 * The labels below a drawing area, those at its ends within it
 *
 * @returns the labels
 */
export function StatAxis({ labels }: StatAxisProps) {
    return (
        <div aria-hidden={true} className={"relative h-4 text-[11px]/4 text-zinc-500 tabular-nums dark:text-zinc-400"}>
            {labels.map(({ at, text }) => (
                <span
                    key={at}
                    className={"absolute top-0 whitespace-nowrap"}
                    style={{ left: `${at * 100}%`, translate: at === 0 ? "0" : at === 1 ? "-100%" : "-50%" }}
                >
                    {text}
                </span>
            ))}
        </div>
    );
}
