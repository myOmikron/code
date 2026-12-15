// PROTOTYPE — throwaway. School A · Astrolabium, the deck builder as an observatory:
// the sky (search) on the left, the instrument (curve and colours around the
// commander) in the middle with the list beneath it, the lens (preview) on the right.
import "./astrolabium.css";
import { TYPE_LABEL, count, euro } from "../data";
import type { ArcanaBuild, ArcanaCard } from "../data";
import { Go, MANA_HUE, Mana, Sigil, runes } from "../sigil";
import { useWorkbench } from "../workbench";
import type { Workbench } from "../workbench";
import { AstroNav, Ticks, arc, polar } from "./home";

const SIZE = 520;
const C = SIZE / 2;
const HUB = 96;
const BAR = 92;

/** An annular wedge between two radii and two angles */
const wedge = (r1: number, r2: number, from: number, to: number) => {
    const [a, b] = polar(C, C, r2, from);
    const [c, d] = polar(C, C, r2, to);
    const [e, f] = polar(C, C, r1, to);
    const [g, h] = polar(C, C, r1, from);
    return `M${a},${b} A${r2},${r2} 0 0 1 ${c},${d} L${e},${f} A${r1},${r1} 0 0 0 ${g},${h} Z`;
};

function Dial({ build, bench }: { build: ArcanaBuild; bench: Workbench }) {
    const most = Math.max(4, ...bench.curve);
    const target = build.deck.target;
    const done = target ? Math.min(1, bench.total / target) : 1;
    const devotion = Object.entries(bench.devotion).filter(([, n]) => n > 0);
    const pips = devotion.reduce((sum, [, n]) => sum + n, 0);
    let at = 0;

    return (
        <svg
            viewBox={`0 0 ${SIZE} ${SIZE}`}
            className={"mx-auto block w-full max-w-[520px]"}
            role={"img"}
            aria-label={"Manakurve und Farben"}
        >
            <defs>
                <clipPath id={"astro-build-hub"}>
                    <circle cx={C} cy={C} r={HUB - 8} />
                </clipPath>
            </defs>

            <g style={{ color: "#b89b5e" }}>
                <circle cx={C} cy={C} r={250} fill={"none"} stroke={"currentColor"} strokeWidth={1} />
                <Ticks cx={C} cy={C} r={250} length={9} />
            </g>

            {/* devotion: the coloured mana in the costs, as arcs on the outer ring */}
            <g>
                {devotion.map(([color, n]) => {
                    const from = (at / pips) * 360;
                    at += n;
                    const to = (at / pips) * 360;
                    const [lx, ly] = polar(C, C, 222, (from + to) / 2);
                    return (
                        <g key={color}>
                            <path
                                d={arc(C, C, 232, from + 1.2, to - 1.2)}
                                stroke={MANA_HUE[color]}
                                strokeWidth={6}
                                fill={"none"}
                            />
                            <image href={`/card-symbols/${color}.svg`} x={lx - 7} y={ly - 7} width={14} height={14} />
                        </g>
                    );
                })}
                {pips === 0 && (
                    <circle
                        cx={C}
                        cy={C}
                        r={232}
                        fill={"none"}
                        stroke={"#b89b5e"}
                        strokeOpacity={0.3}
                        strokeWidth={6}
                    />
                )}
            </g>

            {/* the curve: one sector per mana value, nonland cards outward from the hub */}
            <g className={"arc-turn-back"} style={{ ["--arc-turn" as string]: "500s" }}>
                <circle
                    cx={C}
                    cy={C}
                    r={HUB + BAR + 14}
                    fill={"none"}
                    stroke={"#b89b5e"}
                    strokeWidth={0.5}
                    strokeDasharray={"1 4"}
                />
            </g>
            {bench.curve.map((n, mv) => {
                const from = mv * 45 + 4;
                const to = (mv + 1) * 45 - 4;
                const length = (n / most) * BAR;
                const [tx, ty] = polar(C, C, HUB + BAR + 26, (from + to) / 2);
                return (
                    <g key={mv}>
                        <path d={wedge(HUB + 6, HUB + 6 + BAR, from, to)} fill={"#b89b5e"} opacity={0.07} />
                        {n > 0 && (
                            <path
                                d={wedge(HUB + 6, HUB + 6 + length, from, to)}
                                fill={"#8fc7d9"}
                                opacity={0.75}
                                style={{ transition: "d 0.4s" }}
                            />
                        )}
                        <text
                            x={tx}
                            y={ty}
                            textAnchor={"middle"}
                            dominantBaseline={"middle"}
                            fontSize={11}
                            fill={"#e6cf93"}
                            className={"astro-mono"}
                        >
                            {mv === 7 ? "7+" : mv}
                            <tspan fill={"#9a9686"} fontSize={9}>{` ·${n}`}</tspan>
                        </text>
                    </g>
                );
            })}

            {/* hub: the commander under glass, the count on its rim */}
            <circle cx={C} cy={C} r={HUB} fill={"#070b17"} stroke={"#b89b5e"} strokeWidth={1} />
            {build.deck.art ? (
                // The slot carries the whole card; shifting it up puts the art box in the hub
                <image
                    href={build.deck.art}
                    x={C - 120}
                    y={C - 135}
                    width={240}
                    height={335}
                    preserveAspectRatio={"xMidYMin slice"}
                    clipPath={"url(#astro-build-hub)"}
                    className={"astro-art"}
                />
            ) : (
                <g transform={`translate(${C - 70} ${C - 70})`} style={{ color: "#b89b5e" }}>
                    <Sigil seed={build.deck.name} colors={build.deck.colors} size={140} />
                </g>
            )}
            <circle cx={C} cy={C} r={HUB - 8} fill={"none"} stroke={"#e6cf93"} strokeWidth={0.7} />
            <path
                d={arc(C, C, HUB - 3, 0, Math.max(0.5, done * 359.9))}
                stroke={done >= 1 ? "#e6cf93" : "#8fc7d9"}
                strokeWidth={3}
                fill={"none"}
            />
        </svg>
    );
}

function Row({ card, bench }: { card: ArcanaCard; bench: Workbench }) {
    return (
        <li
            className={"astro-row group flex items-center gap-2 border-t border-[#b89b5e]/10 px-1 py-1"}
            data-on={bench.hovered?.id === card.id}
            onMouseEnter={() => bench.setHovered(card)}
        >
            <span className={"astro-mono w-7 text-right text-xs text-[#e6cf93]"}>{card.quantity}×</span>
            <span className={"min-w-0 flex-1 truncate"}>{card.name}</span>
            <Mana symbols={card.cost} className={"size-3.5"} />
            {card.zone !== "Commander" && (
                <span className={"flex gap-1 opacity-60 transition group-hover:opacity-100"}>
                    <button
                        className={"astro-btn !h-7 !min-w-7 text-sm"}
                        onClick={() => bench.remove(card.id)}
                        aria-label={`${card.name} entfernen`}
                    >
                        −
                    </button>
                    <button
                        className={"astro-btn !h-7 !min-w-7 text-sm"}
                        onClick={() => bench.add(card)}
                        aria-label={`${card.name} hinzufügen`}
                    >
                        +
                    </button>
                </span>
            )}
        </li>
    );
}

export function AstroBuilder({ build }: { build: ArcanaBuild }) {
    const bench = useWorkbench(build);
    const target = build.deck.target;
    const lens = bench.hovered ?? bench.cards.find((card) => card.zone === "Commander") ?? bench.cards[0] ?? null;

    return (
        <div className={"astro pb-28"}>
            <header className={"mx-auto flex max-w-[96rem] flex-col items-center gap-4 px-4 pt-6"}>
                <AstroNav here={"/decks"} />
                <div className={"astro-rule w-full"} />
                <div className={"flex w-full flex-wrap items-end justify-between gap-4"}>
                    <div className={"flex items-center gap-3"}>
                        <Sigil
                            seed={build.deck.name}
                            colors={build.deck.colors}
                            size={56}
                            className={"text-[#b89b5e]"}
                        />
                        <div>
                            <Go to={"/decks"} variant={"A"} className={"astro-label astro-link"}>
                                ← Sternkarte
                            </Go>
                            <h1 className={"astro-caps text-3xl leading-tight text-[#e6cf93] sm:text-4xl"}>
                                {build.deck.name}
                            </h1>
                            <p className={"text-xs tracking-[0.3em] text-[#b89b5e]"}>{runes(build.deck.name)}</p>
                        </div>
                    </div>
                    <div className={"astro-mono flex items-baseline gap-6 text-right"}>
                        <div>
                            <p className={"astro-label"}>Karten</p>
                            <p className={"text-4xl text-[#e8e4d8]"}>
                                {bench.total}
                                <span className={"text-lg text-[#9a9686]"}>{target ? `/${target}` : ""}</span>
                            </p>
                        </div>
                        <div>
                            <p className={"astro-label"}>Wert</p>
                            <p className={"text-xl text-[#e6cf93]"}>{euro(bench.valueCents)}</p>
                        </div>
                    </div>
                </div>
            </header>

            <main
                className={
                    "mx-auto mt-6 grid max-w-[96rem] gap-6 px-4 lg:grid-cols-[18rem_minmax(0,1fr)] xl:grid-cols-[19rem_minmax(0,1fr)_19rem]"
                }
            >
                {/* the sky: what can be pulled into the deck */}
                <aside className={"astro-plate order-2 flex max-h-[85vh] flex-col p-4 lg:sticky lg:top-6 lg:order-1"}>
                    <p className={"astro-label"}>Himmel absuchen</p>
                    <input
                        className={"astro-input mt-2"}
                        placeholder={"Name oder Scryfall-Suche …"}
                        value={bench.query}
                        onChange={(event) => bench.setQuery(event.target.value)}
                    />
                    <p className={"astro-mono mt-2 h-4 text-[10px] text-[#9a9686]"}>
                        {bench.searching ? "das Fernrohr dreht sich …" : `${bench.results.length} Funde`}
                    </p>
                    <ul className={"astro-scroll mt-2 -mr-2 flex-1 overflow-y-auto pr-2"}>
                        {bench.results.map((card) => (
                            <li
                                key={card.id}
                                className={"astro-row flex items-center gap-2 border-t border-[#b89b5e]/10 py-1.5 pl-1"}
                                onMouseEnter={() => bench.setHovered(card)}
                            >
                                <span className={"min-w-0 flex-1"}>
                                    <span className={"block truncate"}>{card.name}</span>
                                    <span className={"astro-mono block truncate text-[10px] text-[#9a9686]"}>
                                        {card.typeLine}
                                    </span>
                                </span>
                                <Mana symbols={card.cost} className={"size-3"} />
                                <button
                                    className={"astro-btn shrink-0"}
                                    onClick={() => bench.add(card)}
                                    aria-label={`${card.name} hinzufügen`}
                                >
                                    +
                                </button>
                            </li>
                        ))}
                    </ul>
                </aside>

                {/* the instrument and, beneath it, the list it measures */}
                <section className={"order-1 lg:order-2"}>
                    <Dial build={build} bench={bench} />
                    <p className={"mt-2 text-center text-sm text-[#9a9686] italic"}>
                        {build.description ?? `${build.deck.format} · ${build.deck.commander ?? "ohne Kommandeur"}`}
                    </p>
                    <div className={"mt-8 columns-1 gap-8 md:columns-2"}>
                        {bench.groups.map((group) => (
                            <section key={group.type} className={"mb-6 break-inside-avoid"}>
                                <h3 className={"flex items-baseline gap-3 border-b border-[#b89b5e]/40 pb-1"}>
                                    <span className={"astro-caps text-lg text-[#e6cf93]"}>
                                        {TYPE_LABEL[group.type]}
                                    </span>
                                    <span className={"astro-mono ml-auto text-xs text-[#9a9686]"}>
                                        {count(group.count)}
                                    </span>
                                </h3>
                                <ul>
                                    {group.cards.map((card) => (
                                        <Row key={card.id} card={card} bench={bench} />
                                    ))}
                                </ul>
                            </section>
                        ))}
                    </div>
                </section>

                {/* the lens */}
                <aside className={"order-3 hidden xl:block"}>
                    <div className={"sticky top-6 flex flex-col items-center"}>
                        <div className={"relative grid aspect-square w-full place-items-center"}>
                            <svg
                                viewBox={"0 0 200 200"}
                                className={"absolute inset-0 size-full text-[#b89b5e]"}
                                aria-hidden={true}
                            >
                                <g className={"arc-turn"} style={{ ["--arc-turn" as string]: "200s" }}>
                                    <Ticks cx={100} cy={100} r={98} length={5} />
                                </g>
                                <circle
                                    cx={100}
                                    cy={100}
                                    r={92}
                                    fill={"none"}
                                    stroke={"currentColor"}
                                    strokeWidth={0.6}
                                />
                            </svg>
                            {lens?.image ? (
                                <img
                                    key={lens.id}
                                    src={lens.image}
                                    alt={lens.name}
                                    className={
                                        "arc-rise relative w-[66%] rounded-[4.5%] shadow-[0_0_0_1px_#b89b5e,0_20px_40px_-10px_#000]"
                                    }
                                />
                            ) : (
                                <Sigil seed={lens?.name ?? build.deck.name} size={"60%"} className={"text-[#b89b5e]"} />
                            )}
                        </div>
                        {lens && (
                            <div className={"mt-2 text-center"}>
                                <p className={"astro-caps text-lg"}>{lens.name}</p>
                                <p className={"astro-mono text-[10px] text-[#9a9686]"}>
                                    {lens.typeLine} · MW {lens.manaValue} · {euro(lens.priceCents)}
                                </p>
                            </div>
                        )}
                    </div>
                </aside>
            </main>
        </div>
    );
}
