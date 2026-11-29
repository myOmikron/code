import clsx from "clsx";

/**
 * The properties for {@link Ring}
 */
export type RingProps = {
    /** How many of the nine chevrons are lit, `0` by default */
    chevrons?: number;
    /** Run a light around the glyph band, for something in progress */
    spinning?: boolean;
    /** Additional classes, the ring takes its size from them */
    className?: string;
};

const GLYPHS = Array.from({ length: 36 }, (_, i) => i);
const GLYPH_SHAPES = [
    "M-1.4 0L0 -2.2L1.4 0Z",
    "M-1.4 -2H1.4M0 -2V0.4",
    "M-1.2 -2.2L1.2 0M1.2 -2.2L-1.2 0",
    "M0 -1.1m-1.1 0a1.1 1.1 0 1 0 2.2 0a1.1 1.1 0 1 0-2.2 0",
    "M-1.4 0V-2.2H1.4",
    "M-1.4 -2.2L0 0L1.4 -2.2",
];
const LIT_ORDER = [0, 1, 2, 7, 8, 3, 6, 4, 5];

/**
 * A Pegasus gate: a stone ring with a band of glyphs and nine chevrons that light up
 *
 * As a loading indicator a light runs around the band with `spinning`.
 */
export function Ring(props: RingProps) {
    const lit = props.chevrons ?? 0;

    return (
        <svg viewBox={"0 0 100 100"} aria-hidden={"true"} className={clsx(props.className, "shrink-0")}>
            <circle cx={50} cy={50} r={48.5} fill={"#1c2628"} stroke={"#5f7476"} strokeWidth={0.6} />
            <circle cx={50} cy={50} r={36.5} fill={"#020b0d"} stroke={"#5f7476"} strokeWidth={0.6} />
            {GLYPHS.map((i) => (
                <g key={i} transform={`rotate(${i * 10} 50 50) translate(50 10.6)`}>
                    <path
                        d={GLYPH_SHAPES[(i * 7 + 3) % 6]}
                        fill={"none"}
                        strokeWidth={0.8}
                        className={
                            i % 4 === 0 && lit > 0
                                ? "stroke-[#bff6ff] drop-shadow-[0_0_1.4px_#7fe3ff]"
                                : "stroke-[#2f5a5e]"
                        }
                    />
                </g>
            ))}
            {props.spinning && (
                <g className={"origin-center animate-spin [animation-duration:0.9s]"}>
                    <path
                        d={"M50 7.6A42.4 42.4 0 0 1 61 9"}
                        stroke={"#bff6ff"}
                        strokeWidth={3}
                        fill={"none"}
                        strokeLinecap={"round"}
                    />
                </g>
            )}
            {LIT_ORDER.map((order, i) => (
                <g key={i} transform={`rotate(${i * 40} 50 50)`}>
                    <path
                        d={"M45.6 0.8H54.4L52.2 5.4H47.8Z"}
                        strokeWidth={0.4}
                        className={
                            order < lit
                                ? "fill-[#9ff0ff] stroke-[#9ff0ff] drop-shadow-[0_0_2px_#7fe3ff]"
                                : "fill-[#1b3236] stroke-[#3d6b6e]"
                        }
                    />
                </g>
            ))}
        </svg>
    );
}
