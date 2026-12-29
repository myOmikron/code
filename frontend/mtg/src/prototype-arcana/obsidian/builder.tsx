// PROTOTYPE — throwaway. School C · Obsidian, builder: the Ritualkreis. The
// commander stands in the middle of a summoning circle, one sector per card type
// fills with light as the deck grows; search on the left, the chosen sector's
// cards on the right, the curve as ogham-like staves underneath.
import { useState } from "react";
import type { ArcanaBuild, ArcanaCard, CardType } from "../data";
import { TYPE_LABEL, count, euro } from "../data";
import { Go, MANA_HUE, Mana, Sigil, runes } from "../sigil";
import { useWorkbench } from "../workbench";
import type { Workbench } from "../workbench";
import { ObsidianRail } from "./home";
import "./obsidian.css";

const C = 200;
const polar = (radius: number, angle: number) => [C + Math.cos(angle) * radius, C + Math.sin(angle) * radius] as const;

// An annular wedge between two radii and two angles
const wedge = (r0: number, r1: number, a0: number, a1: number) => {
    const large = a1 - a0 > Math.PI ? 1 : 0;
    const [x0, y0] = polar(r1, a0);
    const [x1, y1] = polar(r1, a1);
    const [x2, y2] = polar(r0, a1);
    const [x3, y3] = polar(r0, a0);
    return `M${x0},${y0} A${r1},${r1} 0 ${large} 1 ${x1},${y1} L${x2},${y2} A${r0},${r0} 0 ${large} 0 ${x3},${y3} Z`;
};

export function Circle({
    bench,
    build,
    selected,
    select,
}: {
    bench: Workbench;
    build: ArcanaBuild;
    selected: CardType | null;
    select: (type: CardType | null) => void;
}) {
    const groups = bench.groups.filter((group) => group.type !== "Commander");
    const most = Math.max(1, ...groups.map((group) => group.count));
    const gap = 0.04;
    const span = (Math.PI * 2) / Math.max(1, groups.length);
    const inner = 92;
    const outer = 162;
    const commander = bench.groups.find((group) => group.type === "Commander")?.cards[0] ?? null;
    const band = runes(build.deck.name).replace(/[᛫᛬]/g, "") || "ᛟ";

    return (
        <svg viewBox={"0 0 400 400"} className={"w-full max-w-[560px]"} fill={"none"} aria-label={"Ritualkreis"}>
            <defs>
                <clipPath id={"obs-commander"}>
                    <circle cx={C} cy={C} r={80} />
                </clipPath>
                <radialGradient id={"obs-core"}>
                    <stop offset={"60%"} stopColor={"#000"} stopOpacity={0} />
                    <stop offset={"100%"} stopColor={"#000"} stopOpacity={0.85} />
                </radialGradient>
                <path id={"obs-band"} d={`M${C},${C - 186} a186,186 0 1,1 -0.01,0`} />
            </defs>

            {/* Construction: hexagram and the outer rings */}
            <g stroke={"#e9e4da"} strokeOpacity={0.09} strokeWidth={0.6}>
                <circle cx={C} cy={C} r={196} />
                <circle cx={C} cy={C} r={176} />
                <polygon
                    points={[0, 1, 2].map((i) => polar(196, -Math.PI / 2 + (i * Math.PI * 2) / 3).join(",")).join(" ")}
                />
                <polygon
                    points={[0, 1, 2].map((i) => polar(196, Math.PI / 2 + (i * Math.PI * 2) / 3).join(",")).join(" ")}
                />
            </g>
            <g className={"arc-turn"} style={{ ["--arc-turn" as string]: "400s" }}>
                <text fontSize={9} fill={"#4a4943"} letterSpacing={5} className={"obs-rune"}>
                    <textPath href={"#obs-band"}>{band.repeat(Math.ceil(90 / band.length)).slice(0, 80)}</textPath>
                </text>
            </g>

            {/* One sector per type */}
            {groups.map((group, i) => {
                const a0 = -Math.PI / 2 + i * span + gap;
                const a1 = -Math.PI / 2 + (i + 1) * span - gap;
                const mid = (a0 + a1) / 2;
                const level = group.count / most;
                const [lx, ly] = polar(127, mid);
                const [tx, ty] = polar(170, mid);
                const on = selected === group.type;
                return (
                    <g
                        key={group.type}
                        className={"obs-sector"}
                        data-on={on}
                        role={"button"}
                        tabIndex={0}
                        onClick={() => select(on ? null : group.type)}
                        onKeyDown={(event) => {
                            if (event.key === "Enter" || event.key === " ") select(on ? null : group.type);
                        }}
                    >
                        <path
                            className={"obs-sector-fill"}
                            d={wedge(inner, outer, a0, a1)}
                            fill={"#5fe0c0"}
                            fillOpacity={0.04}
                            stroke={"#2a2c2e"}
                            strokeWidth={1}
                        />
                        <path
                            d={wedge(inner, inner + (outer - inner) * level, a0, a1)}
                            fill={"#5fe0c0"}
                            fillOpacity={0.07 + level * 0.18}
                            style={{ filter: `drop-shadow(0 0 ${2 + level * 8}px rgb(95 224 192 / 0.5))` }}
                        />
                        <text
                            x={lx}
                            y={ly}
                            textAnchor={"middle"}
                            dominantBaseline={"central"}
                            fontSize={20}
                            fill={"#e9e4da"}
                            style={{ fontFamily: "Spectral, serif" }}
                        >
                            {group.count}
                        </text>
                        <text
                            x={tx}
                            y={ty}
                            textAnchor={"middle"}
                            dominantBaseline={"central"}
                            fontSize={6}
                            fill={"#8d897f"}
                            letterSpacing={1.4}
                            style={{ fontFamily: "Syncopate, sans-serif", textTransform: "uppercase" }}
                        >
                            {TYPE_LABEL[group.type]}
                        </text>
                    </g>
                );
            })}

            {/* The commander at the centre */}
            <circle cx={C} cy={C} r={86} stroke={"#5fe0c0"} strokeOpacity={0.35} />
            {commander?.image ? (
                <g
                    clipPath={"url(#obs-commander)"}
                    onMouseEnter={() => bench.setHovered(commander)}
                    onMouseLeave={() => bench.setHovered(null)}
                >
                    {/* The normal image, cropped to its art box */}
                    <image
                        href={commander.image}
                        x={C - 118}
                        y={C - 115}
                        width={236}
                        height={330}
                        preserveAspectRatio={"xMidYMin slice"}
                        style={{ filter: "saturate(0.7) brightness(0.85)" }}
                    />
                    <circle cx={C} cy={C} r={80} fill={"url(#obs-core)"} />
                </g>
            ) : (
                <g color={"#5fe0c0"}>
                    <foreignObject x={C - 60} y={C - 60} width={120} height={120}>
                        <Sigil seed={build.deck.name} colors={build.deck.colors} size={120} />
                    </foreignObject>
                </g>
            )}
        </svg>
    );
}

/** The curve as staves with a notch per card */
export function Staves({ curve }: { curve: Array<number> }) {
    const most = Math.max(1, ...curve);
    return (
        <div className={"flex items-end justify-center gap-4 sm:gap-6"}>
            {curve.map((amount, value) => {
                const step = Math.min(6, 80 / most);
                return (
                    <div
                        key={value}
                        className={"flex flex-col items-center"}
                        title={`${amount} Karten mit Wert ${value}`}
                    >
                        <span className={"mb-1 text-xs text-[var(--obs-dim)] tabular-nums"}>{amount}</span>
                        <svg width={22} height={90} viewBox={"0 0 22 90"} aria-hidden={true}>
                            <line x1={11} y1={2} x2={11} y2={88} stroke={"#2a2c2e"} strokeWidth={1.5} />
                            {Array.from({ length: amount }, (_, i) => {
                                const y = 86 - i * step;
                                const left = i % 2 === 0;
                                return (
                                    <line
                                        key={i}
                                        x1={11}
                                        y1={y}
                                        x2={left ? 3 : 19}
                                        y2={y - 3}
                                        stroke={"#5fe0c0"}
                                        strokeOpacity={0.45 + (0.55 * i) / Math.max(1, amount)}
                                        strokeWidth={1.4}
                                        strokeLinecap={"round"}
                                    />
                                );
                            })}
                        </svg>
                        <span className={"obs-caps mt-1 text-[0.55rem] text-[var(--obs-dim)]"}>
                            {value === 7 ? "7+" : value}
                        </span>
                    </div>
                );
            })}
        </div>
    );
}

function CardRow({ card, bench, action }: { card: ArcanaCard; bench: Workbench; action: "add" | "edit" }) {
    return (
        <div
            className={"obs-row flex items-center gap-3 px-3 py-2"}
            onMouseEnter={() => bench.setHovered(card)}
            onMouseLeave={() => bench.setHovered(null)}
        >
            {action === "edit" && (
                <span className={"obs-carved w-6 shrink-0 text-right tabular-nums"}>{card.quantity}</span>
            )}
            <span className={"min-w-0 flex-1"}>
                <span className={"block truncate"}>{card.name}</span>
                <span className={"block truncate text-xs text-[var(--obs-dim)] italic"}>{card.typeLine}</span>
            </span>
            <Mana symbols={card.cost} className={"size-3.5"} />
            {action === "edit" ? (
                <span className={"flex shrink-0 gap-1"}>
                    <button
                        type={"button"}
                        className={"obs-btn"}
                        onClick={() => bench.remove(card.id)}
                        aria-label={"weniger"}
                    >
                        −
                    </button>
                    <button type={"button"} className={"obs-btn"} onClick={() => bench.add(card)} aria-label={"mehr"}>
                        +
                    </button>
                </span>
            ) : (
                <button
                    type={"button"}
                    className={"obs-btn shrink-0"}
                    onClick={() => bench.add(card)}
                    aria-label={"hinzufügen"}
                >
                    +
                </button>
            )}
        </div>
    );
}

export function ObsidianBuilder({ build }: { build: ArcanaBuild }) {
    const bench = useWorkbench(build);
    const [selected, setSelected] = useState<CardType | null>(null);
    const listed = selected === null ? bench.groups : bench.groups.filter((group) => group.type === selected);
    const target = build.deck.target;
    const complete = target !== null && bench.total >= target;

    return (
        <div className={"obs min-h-svh pb-24 md:pb-0 md:pl-16"}>
            <ObsidianRail />
            <div className={"grid grid-cols-[minmax(0,1fr)] lg:h-svh lg:grid-cols-[20rem_1fr_24rem]"}>
                {/* Left: the incantation */}
                <aside className={"order-3 flex min-h-0 flex-col border-black lg:order-1 lg:border-r"}>
                    <div className={"p-4 pt-8"}>
                        <p className={"obs-caps text-[0.55rem] text-[var(--obs-dim)]"}>Beschwörung</p>
                        <input
                            value={bench.query}
                            onChange={(event) => bench.setQuery(event.target.value)}
                            placeholder={"Rufe eine Karte…"}
                            className={"obs-slot mt-3 w-full px-4 py-3"}
                        />
                        <p className={"mt-2 h-4 text-xs text-[var(--obs-faint)] italic"}>
                            {bench.searching
                                ? "Die Stimmen antworten…"
                                : bench.query.trim().length < 2
                                  ? "Vorschläge, bis du rufst"
                                  : `${bench.results.length} antworten`}
                        </p>
                    </div>
                    <div className={"obs-scroll min-h-0 flex-1 overflow-y-auto px-1 pb-6 max-lg:max-h-[60svh]"}>
                        {bench.results.map((card) => (
                            <CardRow key={card.id} card={card} bench={bench} action={"add"} />
                        ))}
                    </div>
                </aside>

                {/* Centre: the circle */}
                <main
                    className={"order-1 flex min-h-0 flex-col items-center overflow-y-auto px-4 pt-8 pb-8 lg:order-2"}
                >
                    <div className={"flex w-full max-w-[560px] items-start justify-between gap-4"}>
                        <div className={"min-w-0"}>
                            <Go
                                to={"/decks"}
                                variant={"C"}
                                className={"obs-caps text-[0.55rem] text-[var(--obs-dim)] hover:text-[var(--obs-life)]"}
                            >
                                ᛫ Halle der Siegel
                            </Go>
                            <h1 className={"obs-caps obs-carved mt-2 truncate text-xl font-bold sm:text-2xl"}>
                                {build.deck.name}
                            </h1>
                            <p className={"truncate text-sm text-[var(--obs-dim)] italic"}>
                                {build.deck.commander ?? build.deck.format}
                            </p>
                        </div>
                        <div className={"shrink-0 text-right"}>
                            <div className={`text-4xl tabular-nums ${complete ? "obs-life" : "obs-carved"}`}>
                                {bench.total}
                                {target !== null && (
                                    <span className={"text-xl text-[var(--obs-faint)]"}>/{target}</span>
                                )}
                            </div>
                            <div className={"text-xs text-[var(--obs-dim)] tabular-nums"}>{euro(bench.valueCents)}</div>
                        </div>
                    </div>

                    <div className={"mt-4 flex w-full justify-center"}>
                        <Circle bench={bench} build={build} selected={selected} select={setSelected} />
                    </div>

                    <div className={"obs-groove mt-4 w-full max-w-[560px]"} />
                    <div className={"mt-6 flex w-full max-w-[560px] flex-wrap items-end justify-between gap-6"}>
                        <Staves curve={bench.curve} />
                        <div className={"flex items-end gap-3"}>
                            {(["W", "U", "B", "R", "G"] as const).map((color) => {
                                const amount = bench.devotion[color];
                                return (
                                    <div
                                        key={color}
                                        className={"flex flex-col items-center gap-1"}
                                        title={`${amount} ${color}`}
                                    >
                                        <span
                                            className={"obs-mana-dot block"}
                                            style={{
                                                background: MANA_HUE[color],
                                                width: 10 + Math.min(18, amount),
                                                height: 10 + Math.min(18, amount),
                                                opacity: amount === 0 ? 0.15 : 1,
                                            }}
                                        />
                                        <span className={"text-xs text-[var(--obs-dim)] tabular-nums"}>{amount}</span>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                    {build.description && (
                        <p className={"mt-8 max-w-[560px] text-center text-[var(--obs-dim)] italic"}>
                            „{build.description}“
                        </p>
                    )}
                </main>

                {/* Right: the chosen sector */}
                <aside className={"order-2 flex min-h-0 flex-col border-black lg:order-3 lg:border-l"}>
                    <div className={"flex items-baseline justify-between p-4 pt-8"}>
                        <h2 className={"obs-caps obs-carved text-xs"}>
                            {selected === null ? "Alle Kreise" : TYPE_LABEL[selected]}
                        </h2>
                        {selected !== null && (
                            <button
                                type={"button"}
                                onClick={() => setSelected(null)}
                                className={"obs-caps text-[0.5rem] text-[var(--obs-dim)] hover:text-[var(--obs-life)]"}
                            >
                                alle zeigen
                            </button>
                        )}
                    </div>
                    <div className={"obs-scroll min-h-0 flex-1 overflow-y-auto px-1 pb-8"}>
                        {listed.map((group) => (
                            <section key={group.type} className={"mb-4"}>
                                {selected === null && (
                                    <div className={"flex items-center gap-3 px-3 py-2"}>
                                        <span className={"obs-caps text-[0.55rem] text-[var(--obs-dim)]"}>
                                            {TYPE_LABEL[group.type]}
                                        </span>
                                        <div className={"obs-groove flex-1"} />
                                        <span className={"text-xs text-[var(--obs-dim)] tabular-nums"}>
                                            {count(group.count)}
                                        </span>
                                    </div>
                                )}
                                {group.cards.map((card) => (
                                    <CardRow key={card.id} card={card} bench={bench} action={"edit"} />
                                ))}
                            </section>
                        ))}
                    </div>
                </aside>
            </div>

            {/* The card the pointer rests on */}
            {bench.hovered?.image && (
                <img
                    key={bench.hovered.id}
                    src={bench.hovered.image}
                    alt={bench.hovered.name}
                    className={
                        "obs-preview fixed top-1/2 right-[25rem] z-50 hidden w-64 -translate-y-1/2 rounded-[4.5%] lg:block"
                    }
                />
            )}
        </div>
    );
}
