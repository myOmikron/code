// PROTOTYPE — throwaway. School B, Grimoire: the builder as an open folio.
// Verso: the deck typeset as a manuscript, its curve drawn as arched windows
// set out with compasses, its colours as a pentagram. Recto: the Bestiarium,
// the search, whose results are engraved plates; a click inscribes the card.
import { TYPE_LABEL } from "../data";
import type { ArcanaBuild, ArcanaCard } from "../data";
import { Go, Mana } from "../sigil";
import { useWorkbench } from "../workbench";
import type { Workbench } from "../workbench";
import { Progress, RunningHead, ThumbIndex, V, roman } from "./home";
import { QuillField } from "./quill";
import "./grimoire.css";

const curveLabel = (mv: number) => (mv === 0 ? "o" : mv === 7 ? "vii+" : roman(mv));

/** The mana curve as a row of round-arched windows, each struck from its own centre */
function Curve({ curve }: { curve: Array<number> }) {
    const top = Math.max(4, ...curve);
    const base = 150;
    const height = 118;
    return (
        <svg viewBox={"0 0 330 178"} className={"w-full"} role={"img"} aria-label={"Manakurve"}>
            {/* ruled lines, one per two cards */}
            {Array.from({ length: Math.floor(top / 2) + 1 }, (_, i) => {
                const y = base - (i * 2 * height) / top;
                return (
                    <g key={i}>
                        <line x1={14} y1={y} x2={326} y2={y} stroke={"var(--faint)"} strokeWidth={0.4} opacity={0.6} />
                        {i > 0 && (
                            <text x={4} y={y + 3} fontSize={8} fill={"var(--faint)"} fontStyle={"italic"}>
                                {i * 2}
                            </text>
                        )}
                    </g>
                );
            })}
            {curve.map((n, i) => {
                const cx = 34 + i * 40;
                const r = 13;
                const h = (n / top) * height;
                const shaft = Math.max(0, h - r);
                const crown = base - shaft;
                const d =
                    n === 0
                        ? ""
                        : h <= r
                          ? `M ${cx - r} ${base} A ${r} ${h} 0 0 1 ${cx + r} ${base}`
                          : `M ${cx - r} ${base} L ${cx - r} ${crown} A ${r} ${r} 0 0 1 ${cx + r} ${crown} L ${cx + r} ${base}`;
                return (
                    <g key={i}>
                        {n > 0 && (
                            <>
                                {/* the compass: centre pricked, full circle faint */}
                                <circle
                                    cx={cx}
                                    cy={crown}
                                    r={r}
                                    fill={"none"}
                                    stroke={"var(--faint)"}
                                    strokeWidth={0.35}
                                    strokeDasharray={"1.5 2"}
                                />
                                <circle cx={cx} cy={crown} r={0.9} fill={"var(--faint)"} />
                                <path
                                    d={d}
                                    fill={"rgb(179 38 30 / 0.08)"}
                                    stroke={"var(--ink)"}
                                    strokeWidth={1}
                                    className={"gri-draw"}
                                    style={{ ["--i" as string]: i }}
                                />
                                <text
                                    x={cx}
                                    y={base - h - 5}
                                    fontSize={10}
                                    textAnchor={"middle"}
                                    fill={"var(--rubric)"}
                                    fontFamily={"IM Fell English SC"}
                                >
                                    {n}
                                </text>
                            </>
                        )}
                        <text
                            x={cx}
                            y={base + 16}
                            fontSize={10}
                            textAnchor={"middle"}
                            fill={"var(--ink-soft)"}
                            fontStyle={"italic"}
                        >
                            {curveLabel(i)}
                        </text>
                    </g>
                );
            })}
            <line x1={14} y1={base} x2={326} y2={base} stroke={"var(--ink)"} strokeWidth={1} />
        </svg>
    );
}

/** The five colours on a pentagon, each node as large as the colour is devoted to */
function Devotion({ devotion }: { devotion: Workbench["devotion"] }) {
    const order = ["W", "U", "B", "R", "G"] as const;
    const all = order.reduce((sum, color) => sum + devotion[color], 0) || 1;
    const at = (i: number, r: number) => {
        const a = -Math.PI / 2 + (i / 5) * Math.PI * 2;
        return [60 + Math.cos(a) * r, 62 + Math.sin(a) * r] as const;
    };
    const outer = order.map((_, i) => at(i, 42));
    const star = [0, 2, 4, 1, 3].map((i) => outer[i].join(",")).join(" ");
    return (
        <svg viewBox={"0 0 120 124"} className={"w-full max-w-[11rem]"} role={"img"} aria-label={"Farbhingabe"}>
            <circle cx={60} cy={62} r={42} fill={"none"} stroke={"var(--faint)"} strokeWidth={0.4} />
            <polygon
                points={outer.map((p) => p.join(",")).join(" ")}
                fill={"none"}
                stroke={"var(--ink)"}
                strokeWidth={0.5}
            />
            <polygon points={star} fill={"none"} stroke={"var(--faint)"} strokeWidth={0.4} />
            {order.map((color, i) => {
                const [x, y] = outer[i];
                const n = devotion[color];
                const r = 4 + (n / all) * 16;
                return (
                    <g key={color} opacity={n === 0 ? 0.35 : 1}>
                        {n > 0 && (
                            <circle
                                cx={x}
                                cy={y}
                                r={r}
                                fill={"rgb(179 38 30 / 0.1)"}
                                stroke={"var(--rubric)"}
                                strokeWidth={0.6}
                            />
                        )}
                        <image href={`/card-symbols/${color}.svg`} x={x - 4.5} y={y - 4.5} width={9} height={9} />
                        <text
                            x={x}
                            y={y + (y > 62 ? r + 8 : -r - 3)}
                            fontSize={7}
                            textAnchor={"middle"}
                            fill={"var(--ink-soft)"}
                            fontStyle={"italic"}
                        >
                            {n}
                        </text>
                    </g>
                );
            })}
        </svg>
    );
}

/** One line of the manuscript */
function Line({ card, bench }: { card: ArcanaCard; bench: Workbench }) {
    return (
        <li
            className={"gri-entry group flex items-center gap-2 rounded-sm px-1"}
            onMouseEnter={() => bench.setHovered(card)}
            tabIndex={-1}
        >
            <span className={"gri-rubric w-6 shrink-0 text-right"}>{card.quantity}</span>
            <span className={"gri-entry-name min-w-0 truncate"}>{card.name}</span>
            <span className={"gri-leader"} />
            <Mana symbols={card.cost} className={"size-3.5"} />
            {card.zone !== "Commander" && (
                <span className={"flex shrink-0"}>
                    <button
                        className={"gri-mark"}
                        aria-label={`${card.name}: eins weniger`}
                        onClick={() => bench.remove(card.id)}
                    >
                        −
                    </button>
                    <button
                        className={"gri-mark"}
                        aria-label={`${card.name}: eins mehr`}
                        onClick={() => bench.add(card)}
                    >
                        +
                    </button>
                </span>
            )}
        </li>
    );
}

export function GrimoireBuilder({ build }: { build: ArcanaBuild }) {
    const bench = useWorkbench(build);
    const deck = { ...build.deck, cards: bench.total };
    const shown = bench.hovered ?? bench.cards.find((card) => card.zone === "Commander") ?? bench.cards[0] ?? null;
    const held = (name: string) =>
        bench.cards.filter((card) => card.name === name).reduce((sum, card) => sum + card.quantity, 0);

    return (
        <div className={"gri pb-24"}>
            <RunningHead title={deck.name} folio={"fol. iv"} />
            <ThumbIndex />

            <main className={"gri-book gri-leaf mx-auto grid max-w-6xl lg:w-[calc(100%-6rem)] lg:grid-cols-2"}>
                {/* ───────────── Verso: the deck ───────────── */}
                <section className={"relative overflow-hidden px-5 pt-8 pb-16 sm:px-10"}>
                    <QuillField seed={deck.name} opacity={0.11} nib={3} at={[480, 380]} />
                    <div className={"relative"}>
                        <Go to={"/decks"} variant={V} className={"gri-soft text-sm italic hover:text-[var(--rubric)]"}>
                            ‹ zurück ins Register
                        </Go>
                        <h1 className={"gri-sc mt-4 text-4xl leading-tight tracking-wide"}>
                            <span className={"gri-rubric text-5xl"}>{deck.name.charAt(0)}</span>
                            {deck.name.slice(1)}
                        </h1>
                        <p className={"gri-soft italic"}>
                            {deck.commander ? `unter ${deck.commander}` : "ohne Kommandeur"} · {deck.format}
                        </p>
                        {build.description && (
                            <p className={"mt-3 border-l-2 border-[var(--rubric)] pl-3 text-[1rem] italic"}>
                                {build.description}
                            </p>
                        )}

                        <div className={"mt-5 flex flex-wrap items-baseline gap-x-6 gap-y-1"}>
                            <span>
                                <span className={"gri-sc gri-rubric text-2xl"}>{bench.total}</span>
                                {deck.target && <span className={"gri-faint"}> / {deck.target}</span>}
                                <span className={"gri-soft ml-2 italic"}>
                                    {deck.target
                                        ? `${roman(bench.total)} von ${roman(deck.target)} Blättern`
                                        : "Blätter"}
                                </span>
                            </span>
                            <span className={"gri-soft ml-auto italic"}>
                                geschätzt{" "}
                                {new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" }).format(
                                    bench.valueCents / 100,
                                )}
                            </span>
                        </div>
                        <div className={"mt-1"}>
                            <Progress deck={deck} />
                        </div>

                        <div className={"mt-8 grid items-end gap-4 sm:grid-cols-[1fr_10rem]"}>
                            <figure>
                                <Curve curve={bench.curve} />
                                <figcaption className={"gri-faint text-center text-sm italic"}>
                                    Fig. 1 — die Kurve, nach Manawert
                                </figcaption>
                            </figure>
                            <figure className={"flex flex-col items-center"}>
                                <Devotion devotion={bench.devotion} />
                                <figcaption className={"gri-faint text-center text-sm italic"}>
                                    Fig. 2 — Hingabe
                                </figcaption>
                            </figure>
                        </div>

                        <div className={"mt-8 space-y-6"}>
                            {bench.groups.map((group, i) => (
                                <section key={group.type}>
                                    <h2
                                        className={"mb-1 flex items-baseline gap-2 border-b border-[rgb(29_26_22/0.2)]"}
                                    >
                                        <span className={"gri-sc gri-rubric text-sm"}>{roman(i + 1, true)}.</span>
                                        <span className={"gri-sc gri-rubric text-xl"}>{TYPE_LABEL[group.type]}</span>
                                        <span className={"gri-faint ml-auto text-sm italic"}>{roman(group.count)}</span>
                                    </h2>
                                    <ul className={"text-[1.02rem]"}>
                                        {group.cards.map((card) => (
                                            <Line key={card.id} card={card} bench={bench} />
                                        ))}
                                    </ul>
                                </section>
                            ))}
                            {bench.groups.length === 0 && (
                                <p className={"gri-soft italic"}>Die Seite ist leer. Ruft Karten aus dem Bestiarium.</p>
                            )}
                        </div>
                        <p className={"gri-sc gri-rubric mt-10 text-center tracking-[0.4em]"}>❧ Explicit ❧</p>
                    </div>
                    <p className={"gri-faint absolute bottom-5 left-5 italic sm:left-10"}>fol. iv v</p>
                </section>

                {/* ───────────── Recto: the Bestiarium ───────────── */}
                <section className={"relative px-5 pt-8 pb-16 sm:px-10"}>
                    <div
                        className={
                            "sticky top-0 z-10 -mx-5 grid grid-cols-[6.5rem_1fr] gap-4 border-b border-[rgb(29_26_22/0.3)] bg-[var(--vellum)] px-5 pt-3 pb-4 sm:-mx-10 sm:grid-cols-[9rem_1fr] sm:px-10"
                        }
                    >
                        <figure className={"self-start"}>
                            {shown?.image ? (
                                <img
                                    key={shown.image}
                                    src={shown.image}
                                    alt={shown.name}
                                    className={
                                        "arc-rise w-full rounded-[4.5%] shadow-[0_0_0_3px_var(--vellum),0_0_0_4px_rgb(29_26_22/0.45)]"
                                    }
                                />
                            ) : (
                                <div className={"aspect-[5/7] border border-dashed border-[var(--faint)]"} />
                            )}
                        </figure>
                        <div className={"min-w-0"}>
                            <h2 className={"gri-sc text-3xl tracking-[0.15em]"}>
                                <span className={"gri-rubric"}>B</span>estiarium
                            </h2>
                            <p className={"gri-soft mb-3 text-sm italic"}>Was Ihr ruft, wird eingetragen.</p>
                            <input
                                className={"gri-ink"}
                                value={bench.query}
                                onChange={(event) => bench.setQuery(event.target.value)}
                                placeholder={"Name oder Scryfall-Suche …"}
                            />
                            <p className={"gri-faint mt-2 min-h-[1.5em] text-sm italic"}>
                                {bench.searching
                                    ? "der Schreiber blättert …"
                                    : shown
                                      ? `${shown.name} — ${shown.typeLine}`
                                      : ""}
                            </p>
                        </div>
                    </div>

                    <ul className={"mt-6 grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3"}>
                        {bench.results.map((card, i) => {
                            const n = held(card.name);
                            return (
                                <li key={card.id} className={"arc-rise"} style={{ ["--i" as string]: i % 12 }}>
                                    <button
                                        className={"gri-plate group block w-full text-left outline-none"}
                                        onClick={() => bench.add(card)}
                                        onMouseEnter={() => bench.setHovered(card)}
                                        onFocus={() => bench.setHovered(card)}
                                        title={`${card.name} eintragen`}
                                    >
                                        <span
                                            className={
                                                "relative block overflow-hidden rounded-[4.5%] border border-[rgb(29_26_22/0.5)] bg-[var(--vellum-deep)] p-1 group-hover:border-[var(--rubric)] group-focus-visible:border-[var(--rubric)]"
                                            }
                                        >
                                            {card.image ? (
                                                <img
                                                    src={card.image}
                                                    alt={""}
                                                    loading={"lazy"}
                                                    className={
                                                        "gri-engrave block aspect-[5/7] w-full rounded-[4%] object-cover"
                                                    }
                                                />
                                            ) : (
                                                <span className={"block aspect-[5/7]"} />
                                            )}
                                            {n > 0 && (
                                                <span
                                                    className={
                                                        "gri-sc absolute top-2 right-2 rounded-full bg-[var(--rubric)] px-2 text-sm text-[var(--vellum)]"
                                                    }
                                                >
                                                    ×{n}
                                                </span>
                                            )}
                                        </span>
                                        <span className={"gri-sc mt-1.5 block truncate text-[0.95rem] leading-tight"}>
                                            {card.name}
                                        </span>
                                        <span className={"flex items-center justify-between gap-1"}>
                                            <span className={"gri-faint truncate text-xs italic"}>
                                                {TYPE_LABEL[card.type]}
                                            </span>
                                            <Mana symbols={card.cost} className={"size-3"} />
                                        </span>
                                    </button>
                                </li>
                            );
                        })}
                    </ul>
                    {!bench.searching && bench.results.length === 0 && (
                        <p className={"gri-soft mt-8 text-center italic"}>Kein Wesen dieses Namens ist verzeichnet.</p>
                    )}
                    <p className={"gri-faint absolute right-5 bottom-5 italic sm:right-10"}>fol. v r</p>
                </section>
            </main>
        </div>
    );
}
