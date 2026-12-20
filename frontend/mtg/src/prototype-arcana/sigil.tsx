// PROTOTYPE — throwaway. The two ornaments every Arcana variant may use: a sigil
// drawn from a name (same name, same sigil, so it can stand for a deck the way a
// coat of arms does), and a name written in runes. Leaves, not layout: each
// variant styles them through `currentColor` and its own CSS.
import { Link } from "@tanstack/react-router";
import { createContext, useContext } from "react";
import type { CSSProperties, ReactNode } from "react";

/** The variant being looked at; every `Go` carries it on, so a variant sticks across pages */
export const ArcanaVariant = createContext<string | null>(null);

/** A small deterministic random source, so a name always draws the same sigil */
export function seeded(text: string) {
    let h = 2166136261;
    for (let i = 0; i < text.length; i++) {
        h ^= text.charCodeAt(i);
        h = Math.imul(h, 16777619);
    }
    let state = h >>> 0;
    return () => {
        state = (state + 0x6d2b79f5) >>> 0;
        let t = state;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

const FUTHARK: Record<string, string> = {
    a: "ᚨ",
    b: "ᛒ",
    c: "ᚲ",
    d: "ᛞ",
    e: "ᛖ",
    f: "ᚠ",
    g: "ᚷ",
    h: "ᚺ",
    i: "ᛁ",
    j: "ᛃ",
    k: "ᚲ",
    l: "ᛚ",
    m: "ᛗ",
    n: "ᚾ",
    o: "ᛟ",
    p: "ᛈ",
    q: "ᚲ",
    r: "ᚱ",
    s: "ᛊ",
    t: "ᛏ",
    u: "ᚢ",
    v: "ᚹ",
    w: "ᚹ",
    x: "ᚲᛊ",
    y: "ᛃ",
    z: "ᛉ",
    ä: "ᚨᛖ",
    ö: "ᛟᛖ",
    ü: "ᚢᛖ",
    ß: "ᛊᛊ",
    " ": "᛫",
    "-": "᛬",
    "'": "",
};

/** A name in the elder futhark, letter by letter — ornament, not a translation */
export function runes(text: string) {
    return text
        .toLowerCase()
        .replace(/th/g, "ᚦ")
        .replace(/ng/g, "ᛜ")
        .split("")
        .map((char) => FUTHARK[char] ?? (/[ᚠ-ᛰ]/.test(char) ? char : ""))
        .join("");
}

/** The five colours as the sigil marks them */
export const MANA_HUE: Record<string, string> = {
    W: "#f3e9c6",
    U: "#4f8fd8",
    B: "#8a6fa8",
    R: "#d8573c",
    G: "#4fa36a",
    C: "#a9a39a",
};

/**
 * A geometric seal derived from a name: ring, an inscribed polygon or star,
 * chords, nodes. With `colors`, the nodes carry the mana colours.
 */
export function Sigil(props: {
    seed: string;
    colors?: Array<string>;
    size?: number | string;
    className?: string;
    style?: CSSProperties;
    /** Stroke width in the 100-unit viewbox */
    stroke?: number;
    /** Draws itself on mount */
    draw?: boolean;
    /** The rune band around the outside */
    ring?: boolean;
}) {
    const rand = seeded(props.seed);
    const sides = 3 + Math.floor(rand() * 6); // 3..8
    const step = sides >= 5 && rand() > 0.35 ? Math.floor(sides / 2) - (sides % 2 === 0 ? 1 : 0) || 1 : 1;
    const turn = rand() * Math.PI * 2;
    const inner = 0.28 + rand() * 0.22;
    const r = props.ring ? 34 : 42;
    const at = (index: number, radius: number, n = sides) => {
        const angle = turn + (index / n) * Math.PI * 2;
        return [50 + Math.cos(angle) * radius, 50 + Math.sin(angle) * radius] as const;
    };
    const star = Array.from({ length: sides }, (_, i) => at((i * step) % sides, r));
    const chords = Array.from({ length: 1 + Math.floor(rand() * 3) }, () => {
        const a = Math.floor(rand() * sides);
        const b = (a + 1 + Math.floor(rand() * (sides - 1))) % sides;
        return [at(a, r), at(b, r * inner)];
    });
    const colors = props.colors && props.colors.length > 0 ? props.colors : [];
    const nodes = Array.from({ length: sides }, (_, i) => at(i, r));
    const band = runes(props.seed).replace(/[᛫᛬]/g, "").slice(0, 18) || "ᛟ";
    const dash = props.draw
        ? { strokeDasharray: 400, strokeDashoffset: 400, animation: "arc-draw 2.6s ease-out forwards" }
        : {};

    return (
        <svg
            viewBox={"0 0 100 100"}
            width={props.size ?? 64}
            height={props.size ?? 64}
            className={props.className}
            style={props.style}
            fill={"none"}
            stroke={"currentColor"}
            strokeWidth={props.stroke ?? 1}
            strokeLinecap={"round"}
            aria-hidden={true}
        >
            {props.ring && (
                <>
                    <circle cx={50} cy={50} r={47} style={dash} />
                    <circle cx={50} cy={50} r={39} style={dash} opacity={0.7} />
                    <path id={`ring-${props.seed}`} d={"M50,7 a43,43 0 1,1 -0.01,0"} stroke={"none"} />
                    <text fontSize={6.4} fill={"currentColor"} stroke={"none"} letterSpacing={2.2} opacity={0.85}>
                        <textPath href={`#ring-${props.seed}`}>
                            {band.repeat(Math.ceil(42 / band.length)).slice(0, 40)}
                        </textPath>
                    </text>
                </>
            )}
            <circle cx={50} cy={50} r={r} style={dash} />
            <polygon points={star.map((p) => p.join(",")).join(" ")} style={dash} />
            {step !== 1 && <polygon points={nodes.map((p) => p.join(",")).join(" ")} opacity={0.45} style={dash} />}
            <circle cx={50} cy={50} r={r * inner} style={dash} />
            {chords.map(([a, b], i) => (
                <line key={i} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} style={dash} />
            ))}
            {nodes.map(([x, y], i) => (
                <circle
                    key={i}
                    cx={x}
                    cy={y}
                    r={colors.length > 0 ? 2.6 : 1.6}
                    fill={colors.length > 0 ? MANA_HUE[colors[i % colors.length]] : "currentColor"}
                    stroke={colors.length > 0 ? "currentColor" : "none"}
                    strokeWidth={0.6}
                />
            ))}
            <circle cx={50} cy={50} r={1.8} fill={"currentColor"} stroke={"none"} />
        </svg>
    );
}

/** Mana symbols from the app's own icons */
export function Mana({ symbols, className = "size-4" }: { symbols: Array<string>; className?: string }) {
    return (
        <span className={"inline-flex items-center gap-0.5"}>
            {(symbols.length > 0 ? symbols : ["C"]).map((symbol, i) => (
                <img key={i} src={`/card-symbols/${symbol}.svg`} alt={symbol} className={className} />
            ))}
        </span>
    );
}

/** A router link by plain path — the variants carry hrefs as data. Keeps `?variant=` */
export function Go(props: {
    to: string;
    variant?: string;
    className?: string;
    style?: CSSProperties;
    title?: string;
    on?: boolean;
    children?: ReactNode;
}) {
    const variant = useContext(ArcanaVariant) ?? props.variant;
    return (
        <Link
            to={props.to as "/home"}
            search={(variant ? { variant } : {}) as never}
            className={props.className}
            style={props.style}
            title={props.title}
            data-on={props.on ? "true" : undefined}
        >
            {props.children}
        </Link>
    );
}

/** Where the app's sections live; every variant draws its own navigation from it */
export const SECTIONS = [
    { to: "/home", label: "Start", rune: "ᛟ" },
    { to: "/decks", label: "Decks", rune: "ᛞ" },
    { to: "/collections", label: "Sammlung", rune: "ᚲ" },
    { to: "/watch-lists", label: "Beobachtung", rune: "ᛁ" },
    { to: "/global/decks", label: "Entdecken", rune: "ᛖ" },
    { to: "/tournaments", label: "Turniere", rune: "ᛏ" },
    { to: "/game-utils", label: "Spieltisch", rune: "ᛋ" },
    { to: "/scan", label: "Scanner", rune: "ᛊ" },
];
