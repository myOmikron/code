// PROTOTYPE — throwaway. Round five of the Grimoire: the builders of B1 (Hauch)
// and B2 (Tinte), in the look of their homepages and laid out after C's
// Ritualkreis — the search on the left, a compass circle in the middle with one
// sector per card type (hatched by quill as the type fills), the chosen sector's
// cards on the right, the curve and the colours as pen drawings under the circle.
import { useId, useMemo, useState } from "react";
import type { ArcanaBuild, ArcanaCard, CardType } from "../data";
import { TYPE_LABEL, euro } from "../data";
import { MANA_HUE, Mana, Sigil, runes, seeded } from "../sigil";
import { useWorkbench } from "../workbench";
import type { Workbench } from "../workbench";
import "./grimoire.css";
import { roman } from "./home";
import { FaceCard, TopBar } from "./home-quill";
import type { Tone } from "./home-quill";
import { Bleed, QuillField, QuillRule, arc, blot, circle, line, stroke } from "./quill";
import type { P } from "./quill";

type Bench = Workbench;
const C = 200;
const polar = (radius: number, angle: number): P => [C + Math.cos(angle) * radius, C + Math.sin(angle) * radius];

/** An annular wedge between two radii and two angles */
const wedge = (r0: number, r1: number, a0: number, a1: number) => {
    const large = a1 - a0 > Math.PI ? 1 : 0;
    const [x0, y0] = polar(r1, a0);
    const [x1, y1] = polar(r1, a1);
    const [x2, y2] = polar(r0, a1);
    const [x3, y3] = polar(r0, a0);
    return `M${x0},${y0} A${r1},${r1} 0 ${large} 1 ${x1},${y1} L${x2},${y2} A${r0},${r0} 0 ${large} 0 ${x3},${y3} Z`;
};

/**
 * The compass circle: the commander in the middle, one sector per type around
 * it. A sector fills from the inside with hatching, as far as its type is
 * strong; every ring and every divider is a pen stroke.
 */
function CompassCircle({
    bench,
    build,
    tone,
    selected,
    select,
}: {
    bench: Bench;
    build: ArcanaBuild;
    tone: Tone;
    selected: CardType | null;
    select: (type: CardType | null) => void;
}) {
    const id = useId().replace(/:/g, "");
    const groups = bench.groups.filter((group) => group.type !== "Commander");
    const most = Math.max(1, ...groups.map((group) => group.count));
    const span = (Math.PI * 2) / Math.max(1, groups.length);
    const inner = 88;
    const outer = 158;
    const commander = bench.groups.find((group) => group.type === "Commander")?.cards[0] ?? null;
    const nib = tone === "hauch" ? 1.5 : 2.2;

    // The pen work does not depend on the counts, only on how many sectors there are
    const ink = useMemo(() => {
        const rand = seeded(`compass-${build.deck.name}-${groups.length}`);
        const paths: Array<string> = [];
        const add = (points: Array<P>, width: number) => paths.push(stroke(points, width, rand));
        add(circle([C, C], 192, rand), nib * 1.1);
        if (tone === "tinte") add(circle([C, C], 186, rand), nib * 0.5);
        add(circle([C, C], outer, rand), nib);
        add(circle([C, C], inner, rand), nib);
        add(circle([C, C], inner - 6, rand), nib * 0.5);
        for (let i = 0; i < groups.length; i++) {
            const a = -Math.PI / 2 + i * span;
            add(line(polar(inner, a), polar(tone === "tinte" ? 192 : outer + 8, a), 5), nib * 0.7);
        }
        if (tone === "tinte") {
            // the hexagram the circle was laid out with, very faint
            for (const turn of [-Math.PI / 2, Math.PI / 2]) {
                const tri = [0, 1, 2, 0].map((k) => polar(192, turn + (k * Math.PI * 2) / 3));
                add(
                    tri.flatMap((p, k) => (k === 0 ? [] : line(tri[k - 1], p, 6))),
                    nib * 0.35,
                );
            }
            add(arc([C, C], 200, -2.6, -1.9, 4), nib * 0.4);
        }
        const blots = tone === "tinte" ? [blot(polar(196, 0.7), 2.6, rand), blot(polar(150, 3.9), 1.6, rand)] : [];
        return { paths, blots };
    }, [build.deck.name, groups.length, tone, nib, span]);

    const band = (runes(build.deck.name).replace(/[᛫᛬]/g, "") || "ᛟ").repeat(14).slice(0, 70);

    return (
        <svg viewBox={"0 0 400 400"} className={"w-full max-w-[540px]"} aria-label={"Zirkel der Kartentypen"}>
            <defs>
                <Bleed id={`cb${id}`} amount={tone === "hauch" ? 1.2 : 2} />
                <clipPath id={`cc${id}`}>
                    <circle cx={C} cy={C} r={inner - 8} />
                </clipPath>
                <pattern
                    id={`ch${id}`}
                    width={5}
                    height={5}
                    patternUnits={"userSpaceOnUse"}
                    patternTransform={"rotate(38)"}
                >
                    <line
                        x1={0}
                        y1={0}
                        x2={0}
                        y2={5}
                        stroke={"var(--ink)"}
                        strokeWidth={tone === "hauch" ? 0.5 : 0.8}
                    />
                </pattern>
                <pattern
                    id={`cx${id}`}
                    width={6}
                    height={6}
                    patternUnits={"userSpaceOnUse"}
                    patternTransform={"rotate(-42)"}
                >
                    <line x1={0} y1={0} x2={0} y2={6} stroke={"var(--ink)"} strokeWidth={0.6} />
                </pattern>
                <path id={`cr${id}`} d={`M${C},${C - 174} a174,174 0 1,1 -0.01,0`} />
            </defs>

            {tone === "tinte" && (
                <text fontSize={9} fill={"var(--faint)"} letterSpacing={4} opacity={0.7}>
                    <textPath href={`#cr${id}`}>{band}</textPath>
                </text>
            )}

            {groups.map((group, i) => {
                const a0 = -Math.PI / 2 + i * span + 0.015;
                const a1 = -Math.PI / 2 + (i + 1) * span - 0.015;
                const mid = (a0 + a1) / 2;
                const level = group.count / most;
                const reach = inner + (outer - inner) * level;
                const [lx, ly] = polar((inner + outer) / 2, mid);
                const [tx, ty] = polar(tone === "tinte" ? 166 : 172, mid);
                const on = selected === group.type;
                return (
                    <g
                        key={group.type}
                        className={"gri-sector"}
                        data-on={on}
                        role={"button"}
                        tabIndex={0}
                        aria-pressed={on}
                        aria-label={`${TYPE_LABEL[group.type]}: ${group.count}`}
                        onClick={() => select(on ? null : group.type)}
                        onKeyDown={(event) => {
                            if (event.key === "Enter" || event.key === " ") {
                                event.preventDefault();
                                select(on ? null : group.type);
                            }
                        }}
                    >
                        <path
                            className={"gri-sector-wash"}
                            d={wedge(inner, outer, a0, a1)}
                            fill={"var(--ink)"}
                            fillOpacity={0.02}
                        />
                        <path d={wedge(inner, reach, a0, a1)} fill={`url(#ch${id})`} opacity={0.35 + level * 0.35} />
                        {tone === "tinte" && level > 0.6 && (
                            <path
                                d={wedge(inner, inner + (reach - inner) * 0.6, a0, a1)}
                                fill={`url(#cx${id})`}
                                opacity={0.45}
                            />
                        )}
                        <text
                            x={lx}
                            y={ly}
                            textAnchor={"middle"}
                            dominantBaseline={"central"}
                            fontSize={22}
                            fill={"var(--ink)"}
                            stroke={"var(--vellum)"}
                            strokeWidth={4}
                            paintOrder={"stroke"}
                            style={{ fontFamily: "'IM Fell English', serif" }}
                        >
                            {group.count}
                        </text>
                        <text
                            x={tx}
                            y={ty}
                            textAnchor={"middle"}
                            dominantBaseline={"central"}
                            fontSize={8}
                            fill={"var(--ink-soft)"}
                            letterSpacing={0.6}
                            style={{ fontFamily: "'IM Fell English SC', serif" }}
                        >
                            {TYPE_LABEL[group.type]}
                        </text>
                    </g>
                );
            })}

            <g
                fill={"var(--ink)"}
                filter={`url(#cb${id})`}
                opacity={tone === "hauch" ? 0.55 : 0.85}
                pointerEvents={"none"}
            >
                {ink.paths.map((d, i) => (
                    <path key={i} d={d} />
                ))}
                {ink.blots.map((d, i) => (
                    <path key={`b${i}`} d={d} />
                ))}
            </g>

            {commander?.image ? (
                <g
                    clipPath={`url(#cc${id})`}
                    onMouseEnter={() => bench.setHovered(commander)}
                    onMouseLeave={() => bench.setHovered(null)}
                >
                    {/* The normal image, cropped to its art box */}
                    <image
                        href={commander.image}
                        x={C - 116}
                        y={C - 112}
                        width={232}
                        height={324}
                        preserveAspectRatio={"xMidYMin slice"}
                        style={{ filter: tone === "hauch" ? "sepia(0.25)" : "sepia(0.45) contrast(1.05)" }}
                    />
                </g>
            ) : (
                <foreignObject x={C - 56} y={C - 56} width={112} height={112}>
                    <div style={{ color: "var(--ink-soft)" }}>
                        <Sigil seed={build.deck.name} colors={build.deck.colors} size={112} />
                    </div>
                </foreignObject>
            )}
            {tone === "tinte" &&
                [0, 1, 2, 3, 4].map((k) => {
                    const [x, y] = polar(192, -Math.PI / 2 + (k * Math.PI * 2) / 5);
                    return (
                        <g key={k}>
                            <circle cx={x} cy={y} r={2.2} fill={"var(--rubric)"} />
                            <text x={x + 5} y={y - 4} fontSize={9} fontStyle={"italic"} fill={"var(--ink-soft)"}>
                                {"abcde"[k]}
                            </text>
                        </g>
                    );
                })}
        </svg>
    );
}

/** The mana curve as pen strokes: one column per mana value, as tall as it is full */
function QuillCurve({ curve, tone }: { curve: Array<number>; tone: Tone }) {
    const id = useId().replace(/:/g, "");
    const most = Math.max(1, ...curve);
    const strokes = useMemo(() => {
        const rand = seeded(`curve-${curve.join(",")}`);
        const out: Array<string> = [];
        // the baseline, one pull of the pen
        out.push(stroke(line([4, 92], [316, 93], 5), 2, rand));
        curve.forEach((amount, value) => {
            const x = 22 + value * 40;
            const h = (amount / most) * 74;
            if (amount === 0) return;
            if (tone === "tinte") {
                // a round-arched window, like the book's figure
                const pts: Array<P> = [
                    ...line([x - 9, 92], [x - 9, 92 - h + 9], 4),
                    ...arc([x, 92 - h + 9], 9, Math.PI, Math.PI * 2, 2),
                    ...line([x + 9, 92 - h + 9], [x + 9, 92], 4),
                ];
                out.push(stroke(pts, 1.8, rand));
            } else {
                out.push(stroke(line([x, 92], [x, 92 - h], 3), 7, rand));
            }
        });
        return out;
    }, [curve, most, tone]);
    return (
        <figure className={"w-full max-w-[340px]"}>
            <svg viewBox={"0 0 320 112"} className={"w-full"} aria-label={"Manakurve"}>
                <defs>
                    <Bleed id={`qc${id}`} amount={1.2} />
                </defs>
                <g fill={"var(--ink)"} filter={`url(#qc${id})`} opacity={0.85}>
                    {strokes.map((d, i) => (
                        <path key={i} d={d} />
                    ))}
                </g>
                {curve.map((amount, value) => {
                    const x = 22 + value * 40;
                    const h = (amount / most) * 74;
                    return (
                        <g key={value}>
                            {tone === "tinte" && amount > 0 && (
                                <rect
                                    x={x - 8}
                                    y={92 - h + 9}
                                    width={16}
                                    height={h - 9}
                                    fill={"var(--rubric)"}
                                    opacity={0.1}
                                />
                            )}
                            <text
                                x={x}
                                y={88 - h - (tone === "tinte" ? 6 : 4)}
                                textAnchor={"middle"}
                                fontSize={12}
                                fill={amount === most ? "var(--rubric)" : "var(--ink-soft)"}
                            >
                                {amount || ""}
                            </text>
                            <text
                                x={x}
                                y={108}
                                textAnchor={"middle"}
                                fontSize={11}
                                fontStyle={"italic"}
                                fill={"var(--faint)"}
                            >
                                {value === 7 ? "7+" : value}
                            </text>
                        </g>
                    );
                })}
            </svg>
            <figcaption className={"gri-faint text-center text-sm italic"}>
                {tone === "tinte" ? "Fig. 1 — die Karten nach Manawert" : "Manakurve"}
            </figcaption>
        </figure>
    );
}

/** The colours as five circles drawn with the compass, each as large as its share */
function QuillColours({ devotion, tone }: { devotion: Bench["devotion"]; tone: Tone }) {
    const id = useId().replace(/:/g, "");
    const colours = ["W", "U", "B", "R", "G"] as const;
    const total = Math.max(1, ...colours.map((c) => devotion[c]));
    const rings = useMemo(() => {
        const rand = seeded(`colours-${colours.map((c) => devotion[c]).join(",")}`);
        return colours.map((c, i) => {
            const r = devotion[c] === 0 ? 5 : 8 + (devotion[c] / total) * 16;
            return stroke(circle([30 + i * 60, 40], r, rand), devotion[c] === 0 ? 0.9 : 1.6, rand);
        });
    }, [devotion, total]);
    return (
        <figure className={"w-full max-w-[320px]"}>
            <svg viewBox={"0 0 300 84"} className={"w-full"} aria-label={"Farbverteilung"}>
                <defs>
                    <Bleed id={`qd${id}`} amount={1} />
                </defs>
                {colours.map((c, i) => {
                    const r = devotion[c] === 0 ? 5 : 8 + (devotion[c] / total) * 16;
                    return (
                        <g key={c}>
                            {tone === "tinte" && devotion[c] > 0 && (
                                <circle cx={30 + i * 60} cy={40} r={r - 1.5} fill={MANA_HUE[c]} opacity={0.45} />
                            )}
                            <text x={30 + i * 60} y={80} textAnchor={"middle"} fontSize={11} fill={"var(--ink-soft)"}>
                                {devotion[c]}
                            </text>
                        </g>
                    );
                })}
                <g fill={"var(--ink)"} filter={`url(#qd${id})`} opacity={0.8}>
                    {rings.map((d, i) => (
                        <path key={i} d={d} />
                    ))}
                </g>
                {colours.map((c, i) => (
                    <image key={c} href={`/card-symbols/${c}.svg`} x={30 + i * 60 - 6} y={34} width={12} height={12} />
                ))}
            </svg>
            <figcaption className={"gri-faint text-center text-sm italic"}>
                {tone === "tinte" ? "Fig. 2 — die Farben, nach ihrem Gewicht" : "Farben"}
            </figcaption>
        </figure>
    );
}

/** One card in the deck list, with − and + */
function DeckLine({ card, bench, tone }: { card: ArcanaCard; bench: Bench; tone: Tone }) {
    return (
        <li
            className={"gri-row flex items-center gap-2 rounded-sm px-1.5 py-0.5"}
            onMouseEnter={() => bench.setHovered(card)}
            onMouseLeave={() => bench.setHovered(null)}
        >
            <span className={`w-7 shrink-0 text-right tabular-nums ${tone === "tinte" ? "gri-rubric" : "gri-faint"}`}>
                {tone === "tinte" ? roman(card.quantity) : card.quantity}
            </span>
            <span className={"gri-row-name min-w-0 flex-1 truncate"}>{card.name}</span>
            <Mana symbols={card.cost} className={"size-3.5"} />
            {card.zone !== "Commander" && (
                <span className={"flex shrink-0"}>
                    <button
                        type={"button"}
                        className={"gri-mark"}
                        onClick={() => bench.remove(card.id)}
                        aria-label={`${card.name} eine weniger`}
                    >
                        −
                    </button>
                    <button
                        type={"button"}
                        className={"gri-mark"}
                        onClick={() => bench.add(card)}
                        aria-label={`${card.name} eine mehr`}
                    >
                        +
                    </button>
                </span>
            )}
        </li>
    );
}

/** The list on the right: the chosen type, or everything by type */
function DeckList({
    bench,
    tone,
    selected,
    select,
}: {
    bench: Bench;
    tone: Tone;
    selected: CardType | null;
    select: (type: CardType | null) => void;
}) {
    const groups = selected === null ? bench.groups : bench.groups.filter((group) => group.type === selected);
    return (
        <div>
            <div className={"flex items-baseline justify-between gap-3"}>
                <h2 className={"gri-sc text-2xl"}>
                    {selected === null ? (tone === "tinte" ? "Das ganze Werk" : "Alle Karten") : TYPE_LABEL[selected]}
                </h2>
                {selected !== null && (
                    <button type={"button"} className={"gri-link gri-soft text-sm italic"} onClick={() => select(null)}>
                        alle zeigen
                    </button>
                )}
            </div>
            {tone === "tinte" && (
                <QuillRule seed={`list-${selected}`} className={"mt-1 h-2 w-32 text-[var(--ink-soft)] opacity-60"} />
            )}
            <div className={"mt-3 space-y-4"}>
                {groups.map((group, i) => (
                    <section key={group.type}>
                        <h3
                            className={`gri-sc flex items-baseline gap-2 ${tone === "tinte" ? "gri-rubric" : "gri-soft"}`}
                        >
                            {tone === "tinte" && <span>{roman(i + 1, true)}.</span>}
                            <span>{TYPE_LABEL[group.type]}</span>
                            <span className={"gri-leader"} />
                            <span className={"tabular-nums"}>{group.count}</span>
                        </h3>
                        <ul className={"mt-1"}>
                            {group.cards.map((card) => (
                                <DeckLine key={card.id} card={card} bench={bench} tone={tone} />
                            ))}
                        </ul>
                    </section>
                ))}
                {groups.length === 0 && <p className={"gri-soft italic"}>Noch steht hier nichts geschrieben.</p>}
            </div>
        </div>
    );
}

/** The search on the left: a ruled line to write on, and what it finds */
function Search({ bench, tone }: { bench: Bench; tone: Tone }) {
    const inDeck = (card: ArcanaCard) =>
        bench.cards.filter((slot) => slot.name === card.name).reduce((sum, slot) => sum + slot.quantity, 0);
    return (
        <div>
            <h2 className={"gri-sc text-2xl"}>{tone === "tinte" ? "Bestiarium" : "Karten suchen"}</h2>
            <p className={"gri-faint text-sm italic"}>
                {tone === "tinte" ? "Was du rufst, wird eingetragen." : "Ein Klick legt sie ins Deck."}
            </p>
            <input
                className={"gri-ink mt-3"}
                placeholder={"Name oder Scryfall-Suche …"}
                value={bench.query}
                onChange={(event) => bench.setQuery(event.target.value)}
            />
            <p className={"gri-faint mt-1 h-5 text-sm italic"}>
                {bench.searching
                    ? "die Feder sucht …"
                    : bench.query.trim().length < 2
                      ? "Vorschläge"
                      : `${bench.results.length} gefunden`}
            </p>
            {tone === "tinte" ? (
                <div className={"mt-2 grid grid-cols-3 gap-2.5"}>
                    {bench.results.map((card) => {
                        const n = inDeck(card);
                        return (
                            <button
                                key={card.id}
                                type={"button"}
                                className={"gri-result text-left"}
                                onClick={() => bench.add(card)}
                                onMouseEnter={() => bench.setHovered(card)}
                                onMouseLeave={() => bench.setHovered(null)}
                                title={`${card.name} eintragen`}
                            >
                                <span
                                    className={
                                        "block aspect-[63/88] overflow-hidden rounded-[4.5%/3.2%] bg-[var(--vellum-deep)] shadow-[0_0_0_1px_rgb(29_26_22/0.3)]"
                                    }
                                >
                                    {card.image && (
                                        <img
                                            src={card.image}
                                            alt={card.name}
                                            loading={"lazy"}
                                            className={"gri-engrave h-full w-full object-cover"}
                                        />
                                    )}
                                </span>
                                {n > 0 && (
                                    <span
                                        className={
                                            "absolute -top-1.5 -right-1.5 rounded-full bg-[var(--rubric)] px-1.5 text-xs text-[var(--vellum)]"
                                        }
                                    >
                                        ×{n}
                                    </span>
                                )}
                            </button>
                        );
                    })}
                </div>
            ) : (
                <ul className={"mt-1"}>
                    {bench.results.map((card) => {
                        const n = inDeck(card);
                        return (
                            <li
                                key={card.id}
                                className={"gri-row flex items-center gap-2 rounded-sm px-1.5 py-1"}
                                onMouseEnter={() => bench.setHovered(card)}
                                onMouseLeave={() => bench.setHovered(null)}
                            >
                                <span className={"min-w-0 flex-1"}>
                                    <span className={"gri-row-name block truncate"}>{card.name}</span>
                                    <span className={"gri-faint block truncate text-sm italic"}>{card.typeLine}</span>
                                </span>
                                <Mana symbols={card.cost} className={"size-3.5"} />
                                {n > 0 && <span className={"gri-rubric text-sm tabular-nums"}>×{n}</span>}
                                <button
                                    type={"button"}
                                    className={"gri-mark"}
                                    onClick={() => bench.add(card)}
                                    aria-label={`${card.name} hinzufügen`}
                                >
                                    +
                                </button>
                            </li>
                        );
                    })}
                </ul>
            )}
        </div>
    );
}

/** The card the pointer rests on, as a plate floating at the edge of the page */
function Preview({ bench, tone }: { bench: Bench; tone: Tone }) {
    const card = bench.hovered;
    if (!card?.image) return null;
    return (
        <div className={"pointer-events-none fixed right-6 bottom-20 z-30 hidden w-60 xl:block"}>
            <div className={tone === "tinte" ? "gri-face-tinte" : "gri-face-hauch"}>
                <img
                    src={card.image}
                    alt={card.name}
                    className={"gri-face-card block aspect-[63/88] w-full object-cover"}
                />
            </div>
        </div>
    );
}

/** The builder, at either strength */
function QuillBuilder({ build, tone }: { build: ArcanaBuild; tone: Tone }) {
    const bench = useWorkbench(build);
    const [selected, setSelected] = useState<CardType | null>(null);
    const deck = build.deck;
    const target = deck.target;
    const done = target !== null && bench.total >= target;

    return (
        <div className={`gri gri-${tone} relative min-h-full overflow-x-clip`}>
            <QuillField
                seed={`${deck.name}-builder`}
                figure={tone === "tinte" ? "rose" : "construction"}
                opacity={tone === "tinte" ? 0.09 : 0.06}
                nib={tone === "tinte" ? 3 : 2.4}
                letters={false}
                at={[500, 420]}
            />
            <TopBar tone={tone} />

            <main
                className={
                    "relative z-10 mx-auto grid max-w-[96rem] grid-cols-[minmax(0,1fr)] gap-8 px-4 py-8 sm:px-8 lg:grid-cols-[19rem_minmax(0,1fr)_21rem] lg:gap-10"
                }
            >
                {/* Search: left on desktop, last on a phone */}
                <aside className={"order-3 lg:order-1"}>
                    <div className={"gri-panel p-4 lg:sticky lg:top-4 lg:max-h-[calc(100svh-2rem)] lg:overflow-y-auto"}>
                        <Search bench={bench} tone={tone} />
                    </div>
                </aside>

                {/* The circle */}
                <section className={"order-1 flex flex-col items-center lg:order-2"}>
                    <div className={"flex w-full max-w-[540px] items-start gap-4"}>
                        <FaceCard deck={deck} tone={tone} className={"hidden w-20 sm:block"} eager={true} />
                        <div className={"min-w-0 flex-1"}>
                            <p
                                className={`gri-sc text-sm tracking-[0.3em] ${tone === "tinte" ? "gri-rubric" : "gri-faint"}`}
                            >
                                {tone === "tinte" ? "Opus in fieri" : deck.format}
                            </p>
                            <h1 className={"gri-sc truncate text-4xl leading-tight"}>{deck.name}</h1>
                            <p className={"gri-soft truncate italic"}>
                                {tone === "tinte" ? "beschworen unter " : ""}
                                {deck.commander ?? deck.format}
                            </p>
                        </div>
                        <div className={"shrink-0 text-right"}>
                            <p className={`text-4xl leading-none tabular-nums ${done ? "gri-rubric" : ""}`}>
                                {bench.total}
                                <span className={"gri-faint text-2xl"}>{target ? ` / ${target}` : ""}</span>
                            </p>
                            {tone === "tinte" && target && (
                                <p className={"gri-faint text-sm italic"}>
                                    {roman(bench.total)} von {roman(target)} Blättern
                                </p>
                            )}
                            <p className={"gri-soft text-sm tabular-nums"}>{euro(bench.valueCents)}</p>
                        </div>
                    </div>

                    <div className={"mt-4 w-full max-w-[540px]"}>
                        <CompassCircle
                            bench={bench}
                            build={build}
                            tone={tone}
                            selected={selected}
                            select={setSelected}
                        />
                    </div>
                    <p className={"gri-faint -mt-1 text-sm italic"}>
                        {selected === null
                            ? "Ein Feld des Zirkels zeigt nur seine Karten."
                            : `gewählt: ${TYPE_LABEL[selected]}`}
                    </p>

                    <div
                        className={
                            "mt-6 grid w-full max-w-[640px] grid-cols-[minmax(0,1fr)] items-end justify-items-center gap-6 sm:grid-cols-2"
                        }
                    >
                        <QuillCurve curve={bench.curve} tone={tone} />
                        <QuillColours devotion={bench.devotion} tone={tone} />
                    </div>

                    {build.description && (
                        <p
                            className={`mt-8 max-w-[540px] text-lg leading-relaxed ${tone === "tinte" ? "gri-drop" : "gri-soft text-center italic"}`}
                        >
                            {build.description}
                        </p>
                    )}
                </section>

                {/* The chosen sector's cards */}
                <aside className={"order-2 lg:order-3"}>
                    <div className={"gri-panel p-4 lg:sticky lg:top-4 lg:max-h-[calc(100svh-2rem)] lg:overflow-y-auto"}>
                        <DeckList bench={bench} tone={tone} selected={selected} select={setSelected} />
                    </div>
                </aside>
            </main>
            <Preview bench={bench} tone={tone} />
        </div>
    );
}

export function GrimoireBuilderHauch({ build }: { build: ArcanaBuild }) {
    return <QuillBuilder build={build} tone={"hauch"} />;
}

export function GrimoireBuilderTinte({ build }: { build: ArcanaBuild }) {
    return <QuillBuilder build={build} tone={"tinte"} />;
}
