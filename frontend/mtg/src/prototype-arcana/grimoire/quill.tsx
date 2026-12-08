// PROTOTYPE — throwaway. Lines as a dip pen leaves them: each stroke is a filled
// outline whose width follows the nib's pressure — it pools where the pen lands,
// swells and thins along the way, and tails off where it lifts — with a little
// wobble of the hand and a bleed filter for the ink soaking into the vellum.
// Everything here is background: low contrast, behind the text, never read.
import { useId, useMemo } from "react";
import type { CSSProperties } from "react";
import { runes, seeded } from "../sigil";

export type P = readonly [number, number];
export type Rand = () => number;

/** A slow, smooth wobble: two sines with random phases */
const wobble = (rand: Rand, amount: number) => {
    const [f1, f2, p1, p2] = [2 + rand() * 3, 7 + rand() * 6, rand() * 6.3, rand() * 6.3];
    return (t: number) => (Math.sin(t * f1 + p1) + 0.45 * Math.sin(t * f2 + p2)) * amount;
};

/**
 * The outline of one pen stroke along `points`
 *
 * @param points the path the nib follows
 * @param width the widest the stroke gets
 * @param rand the stroke's random source
 * @returns an svg path filling the stroke
 */
export function stroke(points: Array<P>, width: number, rand: Rand) {
    const hand = wobble(rand, width * 0.55);
    const press = wobble(rand, 0.22);
    const lift = 0.15 + rand() * 0.2;
    const left: Array<P> = [];
    const right: Array<P> = [];
    const n = points.length - 1;
    points.forEach(([x, y], i) => {
        const t = i / n;
        const [ax, ay] = points[Math.max(0, i - 1)];
        const [bx, by] = points[Math.min(n, i + 1)];
        const len = Math.hypot(bx - ax, by - ay) || 1;
        const [nx, ny] = [-(by - ay) / len, (bx - ax) / len];
        // lands fast and heavy, lifts slowly
        const envelope = Math.pow(Math.min(1, t / 0.06), 0.5) * Math.pow(Math.min(1, (1 - t) / lift), 0.8);
        const w = (width / 2) * Math.max(0.08, envelope * (0.78 + press(t)));
        const off = hand(t);
        const [cx, cy] = [x + nx * off, y + ny * off];
        left.push([cx + nx * w, cy + ny * w]);
        right.push([cx - nx * w, cy - ny * w]);
    });
    const fmt = (p: P) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
    return `M${left.map(fmt).join("L")}L${right.reverse().map(fmt).join("L")}Z`;
}

export const line = (a: P, b: P, step = 8): Array<P> => {
    const steps = Math.max(8, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / step));
    return Array.from({ length: steps + 1 }, (_, i) => [
        a[0] + ((b[0] - a[0]) * i) / steps,
        a[1] + ((b[1] - a[1]) * i) / steps,
    ]);
};

export const arc = (c: P, r: number, from: number, to: number, step = 8): Array<P> => {
    const steps = Math.max(10, Math.round((Math.abs(to - from) * r) / step));
    return Array.from({ length: steps + 1 }, (_, i) => {
        const a = from + ((to - from) * i) / steps;
        return [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r];
    });
};

/** A compass circle never quite closes: it starts somewhere and overshoots a little */
export const circle = (c: P, r: number, rand: Rand) => {
    const start = rand() * Math.PI * 2;
    return arc(c, r, start, start + Math.PI * 2 + 0.04 + rand() * 0.12);
};

/** A drop of ink: an irregular blob */
export function blot(c: P, r: number, rand: Rand) {
    const n = 11;
    const pts = Array.from({ length: n }, (_, i) => {
        const a = (i / n) * Math.PI * 2;
        const k = r * (0.65 + rand() * 0.55);
        return [c[0] + Math.cos(a) * k, c[1] + Math.sin(a) * k] as P;
    });
    const mid = (a: P, b: P) => `${((a[0] + b[0]) / 2).toFixed(1)} ${((a[1] + b[1]) / 2).toFixed(1)}`;
    return (
        `M${mid(pts[n - 1], pts[0])}` +
        pts.map((p, i) => `Q${p[0].toFixed(1)} ${p[1].toFixed(1)} ${mid(p, pts[(i + 1) % n])}`).join("") +
        "Z"
    );
}

/** The bleed of iron-gall ink into the sheet */
export function Bleed({ id, amount }: { id: string; amount: number }) {
    return (
        <filter id={id} x={"-5%"} y={"-5%"} width={"110%"} height={"110%"}>
            <feTurbulence type={"fractalNoise"} baseFrequency={0.045} numOctaves={2} seed={3} result={"warp"} />
            <feDisplacementMap in={"SourceGraphic"} in2={"warp"} scale={amount} />
            <feGaussianBlur stdDeviation={0.35} />
        </filter>
    );
}

export type QuillFigure = "construction" | "rose" | "corner";

/**
 * A geometer's construction drawn with a quill, as a background
 *
 * @param props.seed what the lines are drawn from; same seed, same drawing
 * @param props.figure which construction
 * @param props.opacity how present it is; keep it low
 * @param props.nib the widest a stroke gets, in units of a 1000-wide sheet
 */
export function QuillField(props: {
    seed: string;
    figure?: QuillFigure;
    opacity?: number;
    nib?: number;
    className?: string;
    style?: CSSProperties;
    /** Where the construction's centre sits, in 0..1000 */
    at?: P;
    /** Compass letters in the margins */
    letters?: boolean;
}) {
    const id = useId().replace(/:/g, "");
    const figure = props.figure ?? "construction";
    const nib = props.nib ?? 3.2;
    const drawing = useMemo(() => {
        const rand = seeded(`${props.seed}-${figure}`);
        const strokes: Array<string> = [];
        const marks: Array<{ at: P; letter: string }> = [];
        const blots: Array<string> = [];
        const [cx, cy] = props.at ?? [520 + rand() * 120, 360 + rand() * 80];
        const c: P = [cx, cy];
        const add = (points: Array<P>, w = nib) => strokes.push(stroke(points, w, rand));

        if (figure === "construction" || figure === "rose") {
            const R = 300 + rand() * 60;
            add(line([-40, cy + 6], [1040, cy - 4]), nib * 0.8);
            add(line([cx + 3, -40], [cx - 5, 1040]), nib * 0.7);
            add(circle(c, R, rand));
            add(circle([cx - R / 2, cy], R / 2 + R / 6, rand), nib * 0.85);
            add(circle([cx + R / 2, cy], R / 2 + R / 6, rand), nib * 0.85);
            add(circle(c, R * 0.36, rand), nib * 0.7);
            // the hexagram, as two triangles each drawn in one go
            for (const turn of [-Math.PI / 2, Math.PI / 2]) {
                const tri = [0, 1, 2, 0].map((k) => {
                    const a = turn + (k * Math.PI * 2) / 3;
                    return [cx + Math.cos(a) * R, cy + Math.sin(a) * R] as P;
                });
                add(
                    tri.flatMap((p, k) => (k === 0 ? [] : line(tri[k - 1], p))),
                    nib * 0.75,
                );
            }
            if (figure === "rose") {
                for (let k = 0; k < 6; k++) {
                    const a = (k * Math.PI) / 3;
                    add(circle([cx + Math.cos(a) * R * 0.5, cy + Math.sin(a) * R * 0.5], R * 0.5, rand), nib * 0.6);
                }
                add(circle(c, R * 1.12, rand), nib * 0.6);
            }
            // rays, short, like a draughtsman checking angles
            for (let k = 0; k < 12; k++) {
                const a = (k / 12) * Math.PI * 2 + 0.02;
                const r0 = R * (1.03 + rand() * 0.04);
                add(
                    line(
                        [cx + Math.cos(a) * r0, cy + Math.sin(a) * r0],
                        [cx + Math.cos(a) * R * 1.2, cy + Math.sin(a) * R * 1.2],
                    ),
                    nib * 0.55,
                );
            }
            ["a", "b", "c", "d", "e"].forEach((letter, k) => {
                const a = -Math.PI / 2 + (k * Math.PI * 2) / 5;
                marks.push({ at: [cx + Math.cos(a) * R, cy + Math.sin(a) * R], letter });
            });
            // stray arcs in the corners: where the compass was tried before
            add(arc([90, 120], 70, 0.2, 1.4), nib * 0.6);
            add(arc([930, 880], 90, 3.4, 4.6), nib * 0.6);
        }
        if (figure === "corner") {
            const R = 260;
            add(circle([0, 0], R, rand), nib * 0.8);
            add(circle([0, 0], R * 0.7, rand), nib * 0.6);
            add(line([0, 0], [R * 1.4, R * 0.5]), nib * 0.6);
            add(line([0, 0], [R * 0.5, R * 1.4]), nib * 0.6);
            add(circle([1000, 1000], R * 1.1, rand), nib * 0.8);
            add(line([1000, 1000], [1000 - R * 1.5, 1000 - R * 0.6]), nib * 0.6);
        }
        for (let k = 0; k < 2 + Math.floor(rand() * 3); k++) {
            blots.push(blot([80 + rand() * 840, 80 + rand() * 840], 2 + rand() * 4, rand));
        }
        return { strokes, marks, blots };
    }, [props.seed, figure, nib, props.at]);

    return (
        <svg
            viewBox={"0 0 1000 1000"}
            preserveAspectRatio={"xMidYMid slice"}
            className={props.className ?? "gri-quill"}
            style={{ opacity: props.opacity ?? 0.12, ...props.style }}
            aria-hidden={true}
        >
            <defs>
                <Bleed id={`q${id}`} amount={3} />
            </defs>
            <g fill={"currentColor"} filter={`url(#q${id})`}>
                {drawing.strokes.map((d, i) => (
                    <path key={i} d={d} />
                ))}
                {drawing.blots.map((d, i) => (
                    <path key={`b${i}`} d={d} />
                ))}
                {props.letters !== false &&
                    drawing.marks.map(({ at, letter }) => (
                        <g key={letter}>
                            <circle cx={at[0]} cy={at[1]} r={nib * 1.3} />
                            <text x={at[0] + 12} y={at[1] - 10} fontSize={30} className={"gri-hand"}>
                                {letter}
                            </text>
                        </g>
                    ))}
            </g>
        </svg>
    );
}

/** A rule drawn across the page with one pull of the pen, flourished at both ends */
export function QuillRule({ seed, className }: { seed: string; className?: string }) {
    const id = useId().replace(/:/g, "");
    const d = useMemo(() => {
        const rand = seeded(`rule-${seed}`);
        const main = stroke(line([30, 20], [970, 21], 6), 3.6, rand);
        const curlL = stroke(arc([30, 13], 7, Math.PI / 2, Math.PI * 2.2, 2), 2, rand);
        const curlR = stroke(arc([970, 28], 7, -Math.PI / 2, Math.PI * 1.2, 2), 2, rand);
        const lozenge = blot([500, 20.5], 4.5, rand);
        return [main, curlL, curlR, lozenge];
    }, [seed]);
    return (
        <svg
            viewBox={"0 0 1000 40"}
            preserveAspectRatio={"none"}
            className={className ?? "h-3 w-full"}
            aria-hidden={true}
        >
            <defs>
                <Bleed id={`r${id}`} amount={1.5} />
            </defs>
            <g fill={"currentColor"} filter={`url(#r${id})`}>
                {d.map((path, i) => (
                    <path key={i} d={path} />
                ))}
            </g>
        </svg>
    );
}

/**
 * The circle a summoning is drawn in: rings, a heptagram, nodes and a band of
 * runes — every line by quill. Meant to sit behind a hero, large and faint.
 */
export function SummoningCircle({
    seed,
    className,
    style,
}: {
    seed: string;
    className?: string;
    style?: CSSProperties;
}) {
    const id = useId().replace(/:/g, "");
    const drawing = useMemo(() => {
        const rand = seeded(`circle-${seed}`);
        const c: P = [500, 500];
        const strokes: Array<string> = [];
        const add = (points: Array<P>, w: number) => strokes.push(stroke(points, w, rand));
        add(circle(c, 470, rand), 5);
        add(circle(c, 452, rand), 2.6);
        add(circle(c, 370, rand), 4);
        add(circle(c, 150, rand), 3);
        const node = (k: number, r: number): P => {
            const a = -Math.PI / 2 + (k * Math.PI * 2) / 7;
            return [500 + Math.cos(a) * r, 500 + Math.sin(a) * r];
        };
        const star = Array.from({ length: 8 }, (_, k) => node((k * 3) % 7, 370));
        add(
            star.flatMap((p, k) => (k === 0 ? [] : line(star[k - 1], p))),
            3.4,
        );
        for (let k = 0; k < 7; k++) {
            add(circle(node(k, 370), 26, rand), 2.4);
            add(line(node(k, 150), node(k, 344)), 1.6);
        }
        return { strokes, blots: [blot([590, 860], 7, rand), blot([212, 300], 4, rand), blot([780, 210], 3, rand)] };
    }, [seed]);
    const band = (runes(seed).replace(/[᛫᛬]/g, "") || "ᛟᚱᛞ").repeat(12).slice(0, 64);
    return (
        <svg viewBox={"0 0 1000 1000"} className={className} style={style} aria-hidden={true}>
            <defs>
                <Bleed id={`s${id}`} amount={4} />
                <path id={`band${id}`} d={"M500,89 a411,411 0 1,1 -0.1,0"} />
            </defs>
            <g fill={"currentColor"} filter={`url(#s${id})`}>
                {drawing.strokes.map((d, i) => (
                    <path key={i} d={d} />
                ))}
                {drawing.blots.map((d, i) => (
                    <path key={`b${i}`} d={d} />
                ))}
                <text fontSize={40} letterSpacing={12}>
                    <textPath href={`#band${id}`}>{band}</textPath>
                </text>
            </g>
        </svg>
    );
}

/** A line with an arrowhead, as a hand would draw it to point at something */
export function QuillArrow({ seed, className }: { seed: string; className?: string }) {
    const d = useMemo(() => {
        const rand = seeded(`arrow-${seed}`);
        const pts: Array<P> = Array.from({ length: 40 }, (_, i) => {
            const t = i / 39;
            return [10 + t * 180, 70 - Math.sin(t * Math.PI) * 50 + t * 10];
        });
        return [
            stroke(pts, 3, rand),
            stroke(line([190, 80], [172, 64], 2), 2.4, rand),
            stroke(line([190, 80], [168, 86], 2), 2.4, rand),
        ];
    }, [seed]);
    return (
        <svg viewBox={"0 0 200 100"} className={className} aria-hidden={true}>
            <g fill={"currentColor"}>
                {d.map((path, i) => (
                    <path key={i} d={path} />
                ))}
            </g>
        </svg>
    );
}
