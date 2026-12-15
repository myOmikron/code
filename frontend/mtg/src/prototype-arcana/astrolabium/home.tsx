// PROTOTYPE — throwaway. School A · Astrolabium, the home page: the member's realm
// as an astrolabe — the deck being built at the hub, every deck a star on the rete.
import { useState } from "react";
import "./astrolabium.css";
import { count, euro, share } from "../data";
import type { ArcanaDeck, ArcanaHome } from "../data";
import { Go, Mana, SECTIONS, Sigil, runes } from "../sigil";

// ───────────── dial parts the school's other pages borrow ─────────────

/** A point on a circle around (cx, cy); 0° is twelve o'clock, clockwise */
export const polar = (cx: number, cy: number, r: number, degrees: number) => {
    const a = ((degrees - 90) * Math.PI) / 180;
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * r] as const;
};

/** An SVG arc path from one angle to another, clockwise */
export const arc = (cx: number, cy: number, r: number, from: number, to: number) => {
    const [x1, y1] = polar(cx, cy, r, from);
    const [x2, y2] = polar(cx, cy, r, to);
    return `M${x1},${y1} A${r},${r} 0 ${to - from > 180 ? 1 : 0} 1 ${x2},${y2}`;
};

/** The limb's degree scale: 360 ticks, longer every 5°, longest every 15° */
export function Ticks({
    cx,
    cy,
    r,
    length = 6,
    numbers = false,
}: {
    cx: number;
    cy: number;
    r: number;
    length?: number;
    numbers?: boolean;
}) {
    return (
        <g stroke={"currentColor"}>
            {Array.from({ length: 360 }, (_, degree) => {
                const long = degree % 15 === 0 ? length : degree % 5 === 0 ? length * 0.6 : length * 0.3;
                const [x1, y1] = polar(cx, cy, r, degree);
                const [x2, y2] = polar(cx, cy, r - long, degree);
                return (
                    <line
                        key={degree}
                        x1={x1}
                        y1={y1}
                        x2={x2}
                        y2={y2}
                        strokeWidth={degree % 15 === 0 ? 0.9 : 0.45}
                        opacity={degree % 5 === 0 ? 0.9 : 0.5}
                    />
                );
            })}
            {numbers &&
                Array.from({ length: 24 }, (_, i) => {
                    const [x, y] = polar(cx, cy, r - length - 6, i * 15);
                    return (
                        <text
                            key={i}
                            x={x}
                            y={y}
                            fontSize={7}
                            fill={"currentColor"}
                            stroke={"none"}
                            textAnchor={"middle"}
                            dominantBaseline={"middle"}
                            className={"astro-mono"}
                            transform={`rotate(${i * 15} ${x} ${y})`}
                        >
                            {i * 15}
                        </text>
                    );
                })}
        </g>
    );
}

/** The school's navigation: a row of brass-ringed runes */
export function AstroNav({ here }: { here: string }) {
    return (
        <nav className={"astro-nav flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-sm"}>
            {SECTIONS.map((section) => (
                <Go
                    key={section.to}
                    to={section.to}
                    variant={"A"}
                    on={section.to === here}
                    className={"astro-caps flex items-center gap-2"}
                >
                    <span className={"astro-nav-rune"}>{section.rune}</span>
                    <span className={"hidden sm:inline"}>{section.label}</span>
                </Go>
            ))}
        </nav>
    );
}

// ───────────── the page ─────────────

const SIZE = 640;
const C = SIZE / 2;
const ORBIT = 228;

/** The dial: hub with the lead deck, rete with the decks, limb with the readouts */
function Astrolabe({
    home,
    picked,
    pick,
}: {
    home: ArcanaHome;
    picked: ArcanaDeck | null;
    pick: (deck: ArcanaDeck | null) => void;
}) {
    const lead = picked ?? home.lead;
    const decks = home.decks.slice(0, 18);
    const most = Math.max(1, ...decks.map((deck) => deck.cards));
    const stars = decks.map((deck, i) => {
        // A gentle wobble off the orbit, so the rete reads as a sky and not as a clock face
        const wobble = ((i * 37) % 5) * 9 - 18;
        return {
            deck,
            at: polar(C, C, ORBIT + wobble, (i / decks.length) * 360 + 8),
            size: 3 + (deck.cards / most) * 5,
        };
    });
    const limb = [
        `${count(home.cards)} KARTEN`,
        `WERT ${euro(home.valueCents)}`,
        `${home.alarms.length} ALARME`,
        `${home.decks.length} DECKS`,
    ];

    return (
        <svg
            viewBox={`0 0 ${SIZE} ${SIZE}`}
            className={"mx-auto block w-full max-w-[680px]"}
            role={"img"}
            aria-label={"Astrolabium"}
        >
            <defs>
                <clipPath id={"astro-hub"}>
                    <circle cx={C} cy={C} r={112} />
                </clipPath>
                <radialGradient id={"astro-vignette"}>
                    <stop offset={"55%"} stopColor={"#070b17"} stopOpacity={0} />
                    <stop offset={"100%"} stopColor={"#070b17"} stopOpacity={0.95} />
                </radialGradient>
                <path id={"astro-limb"} d={`M${C},${C - 296} a296,296 0 1,1 -0.01,0`} />
            </defs>

            {/* the mater: outer limb with its scale and readouts — turns slowly */}
            <g className={"arc-turn"} style={{ ["--arc-turn" as string]: "600s", color: "#b89b5e" }}>
                <circle cx={C} cy={C} r={312} fill={"none"} stroke={"currentColor"} strokeWidth={1.2} />
                <circle cx={C} cy={C} r={306} fill={"none"} stroke={"currentColor"} strokeWidth={0.5} />
                <Ticks cx={C} cy={C} r={306} length={12} />
                <text fontSize={11} fill={"#e6cf93"} className={"astro-mono"} letterSpacing={3}>
                    {limb.map((line, i) => (
                        <textPath key={i} href={"#astro-limb"} startOffset={`${i * 25 + 3}%`}>
                            {line}
                        </textPath>
                    ))}
                </text>
                <circle cx={C} cy={C} r={282} fill={"none"} stroke={"currentColor"} strokeWidth={0.6} />
            </g>

            {/* rune ring — turns the other way */}
            <g className={"arc-turn-back"} style={{ ["--arc-turn" as string]: "420s", color: "#b89b5e" }}>
                <path id={"astro-runes"} d={`M${C},${C - 268} a268,268 0 1,1 -0.01,0`} fill={"none"} />
                <text fontSize={13} fill={"currentColor"} opacity={0.75} letterSpacing={9}>
                    <textPath href={"#astro-runes"}>
                        {runes(`${home.name} ${home.decks.map((deck) => deck.name).join(" ")}`)
                            .replace(/[᛫᛬]/g, "")
                            .padEnd(60, "ᛟᛞᚨᛉ")
                            .slice(0, 60)}
                    </textPath>
                </text>
                <circle
                    cx={C}
                    cy={C}
                    r={254}
                    fill={"none"}
                    stroke={"currentColor"}
                    strokeWidth={0.5}
                    strokeDasharray={"1 5"}
                />
            </g>

            {/* the rete: an open fretwork star that carries the decks */}
            <g className={"arc-turn"} style={{ ["--arc-turn" as string]: "900s" }}>
                <g stroke={"#b89b5e"} strokeWidth={0.7} fill={"none"} opacity={0.55}>
                    <circle cx={C} cy={C + 34} r={190} />
                    <circle cx={C} cy={C} r={150} strokeDasharray={"2 4"} />
                    {Array.from({ length: 12 }, (_, i) => {
                        const [x, y] = polar(C, C, 250, i * 30);
                        return <line key={i} x1={C} y1={C} x2={x} y2={y} opacity={i % 3 === 0 ? 0.9 : 0.35} />;
                    })}
                </g>
                {/* constellation threads between neighbouring decks */}
                <polyline
                    points={stars.map((star) => star.at.join(",")).join(" ")}
                    fill={"none"}
                    stroke={"#8fc7d9"}
                    strokeWidth={0.6}
                    opacity={0.35}
                />
                {stars.map(({ deck, at, size }) => (
                    <g
                        key={deck.id}
                        className={"astro-star"}
                        data-on={lead?.id === deck.id}
                        tabIndex={0}
                        role={"button"}
                        aria-label={deck.name}
                        onMouseEnter={() => pick(deck)}
                        onFocus={() => pick(deck)}
                    >
                        <title>{`${deck.name} · ${deck.cards}${deck.target ? `/${deck.target}` : ""} Karten`}</title>
                        <circle cx={at[0]} cy={at[1]} r={size * 2.6} fill={"#e6cf93"} opacity={0.08} />
                        <path
                            d={`M${at[0]},${at[1] - size * 1.8} L${at[0] + size * 0.4},${at[1]} L${at[0]},${at[1] + size * 1.8} L${at[0] - size * 0.4},${at[1]} Z M${at[0] - size * 1.8},${at[1]} L${at[0]},${at[1] + size * 0.4} L${at[0] + size * 1.8},${at[1]} L${at[0]},${at[1] - size * 0.4} Z`}
                            fill={share(deck) < 1 ? "#8fc7d9" : "#e8e4d8"}
                        />
                    </g>
                ))}
            </g>

            {/* the hub: the deck under the alidade */}
            <g>
                <circle cx={C} cy={C} r={124} fill={"#070b17"} stroke={"#b89b5e"} strokeWidth={1} />
                <g style={{ color: "#b89b5e" }}>
                    <Ticks cx={C} cy={C} r={124} length={6} />
                </g>
                {lead?.art ? (
                    <image
                        href={lead.art}
                        x={C - 170}
                        y={C - 122}
                        width={340}
                        height={244}
                        preserveAspectRatio={"xMidYMid slice"}
                        clipPath={"url(#astro-hub)"}
                        className={"astro-art"}
                    />
                ) : null}
                <circle cx={C} cy={C} r={112} fill={"url(#astro-vignette)"} />
                <circle cx={C} cy={C} r={112} fill={"none"} stroke={"#e6cf93"} strokeWidth={0.8} />
                {lead && (
                    <>
                        <path
                            d={arc(C, C, 118, 0, Math.max(0.5, share(lead) * 359.9))}
                            stroke={"#8fc7d9"}
                            strokeWidth={2}
                            fill={"none"}
                        />
                        <text
                            x={C}
                            y={C + 78}
                            textAnchor={"middle"}
                            fontSize={11}
                            fill={"#e6cf93"}
                            className={"astro-mono"}
                            letterSpacing={2}
                        >
                            {lead.cards}
                            {lead.target ? ` / ${lead.target}` : ""}
                        </text>
                    </>
                )}
            </g>

            {/* the alidade: a fixed pointer to twelve o'clock */}
            <g stroke={"#e6cf93"} strokeWidth={1} fill={"none"}>
                <line x1={C} y1={C - 124} x2={C} y2={C - 316} />
                <path d={`M${C - 6},${C - 304} L${C},${C - 318} L${C + 6},${C - 304}`} />
            </g>
        </svg>
    );
}

export function AstroHome({ home }: { home: ArcanaHome }) {
    const [picked, setPicked] = useState<ArcanaDeck | null>(null);
    const lead = picked ?? home.lead;

    return (
        <div className={"astro pb-28"}>
            <header className={"mx-auto flex max-w-6xl flex-col items-center gap-4 px-4 pt-6"}>
                <AstroNav here={"/home"} />
                <div className={"astro-rule w-full"} />
            </header>

            <main
                className={
                    "mx-auto grid max-w-6xl gap-10 px-4 pt-6 lg:grid-cols-[1fr_minmax(0,680px)_1fr] lg:items-center"
                }
            >
                <section className={"arc-rise order-2 text-center lg:order-1 lg:text-right"}>
                    <p className={"astro-label"}>Nacht über</p>
                    <h1 className={"astro-caps mt-1 text-5xl leading-none text-[#e6cf93]"}>{home.name}</h1>
                    <p className={"mt-2 text-lg tracking-[0.3em] text-[#b89b5e]"}>{runes(home.name)}</p>
                    <p className={"mt-6 text-lg text-[#9a9686] italic"}>
                        Die Sterne stehen, wie du sie gestellt hast. Unter dem Zeiger liegt, was noch nicht fertig ist.
                    </p>
                </section>

                <section className={"order-1 lg:order-2"} onMouseLeave={() => setPicked(null)}>
                    <Astrolabe home={home} picked={picked} pick={setPicked} />
                </section>

                <section className={"arc-rise order-3 text-center lg:text-left"} style={{ ["--i" as string]: 2 }}>
                    {lead ? (
                        <>
                            <p className={"astro-label"}>{picked ? "Im Visier" : "Unter dem Zeiger"}</p>
                            <div className={"mt-3 flex items-center justify-center gap-3 lg:justify-start"}>
                                <Sigil seed={lead.name} colors={lead.colors} size={52} className={"text-[#b89b5e]"} />
                                <div>
                                    <h2 className={"astro-caps text-2xl leading-tight"}>{lead.name}</h2>
                                    <p className={"text-sm text-[#9a9686] italic"}>{lead.commander ?? lead.format}</p>
                                </div>
                            </div>
                            <dl className={"astro-mono mt-4 grid grid-cols-2 gap-x-4 gap-y-1 text-xs"}>
                                <dt className={"text-[#9a9686]"}>Format</dt>
                                <dd>{lead.format}</dd>
                                <dt className={"text-[#9a9686]"}>Karten</dt>
                                <dd>
                                    {lead.cards}
                                    {lead.target ? ` / ${lead.target}` : ""}
                                </dd>
                                <dt className={"text-[#9a9686]"}>Wert</dt>
                                <dd>{euro(lead.priceCents)}</dd>
                                <dt className={"text-[#9a9686]"}>Farben</dt>
                                <dd>
                                    <Mana symbols={lead.colors} className={"size-3.5"} />
                                </dd>
                            </dl>
                            <Go
                                to={lead.href}
                                variant={"A"}
                                className={
                                    "astro-caps astro-plate mt-5 inline-block px-5 py-2 text-[#e6cf93] hover:bg-[#b89b5e]/15"
                                }
                            >
                                Ins Observatorium →
                            </Go>
                        </>
                    ) : (
                        <Go to={"/decks"} variant={"A"} className={"astro-link astro-caps text-xl"}>
                            Den ersten Stern setzen →
                        </Go>
                    )}
                </section>
            </main>

            <section className={"mx-auto mt-14 grid max-w-6xl gap-8 px-4 md:grid-cols-2"}>
                <div className={"arc-rise astro-plate p-5"} style={{ ["--i" as string]: 3 }}>
                    <div className={"flex items-baseline justify-between"}>
                        <h3 className={"astro-caps text-xl text-[#e6cf93]"}>Ephemeris</h3>
                        <span className={"astro-label"}>Preisalarme</span>
                    </div>
                    <table className={"astro-mono mt-3 w-full text-xs"}>
                        <tbody>
                            {home.alarms.length === 0 && (
                                <tr>
                                    <td className={"py-2 text-[#9a9686]"}>Ruhiger Himmel. Kein Alarm.</td>
                                </tr>
                            )}
                            {home.alarms.slice(0, 6).map((alarm, i) => (
                                <tr key={alarm.id} className={"astro-row border-t border-[#b89b5e]/15"}>
                                    <td className={"w-8 py-2 text-[#b89b5e]"}>{String(i + 1).padStart(2, "0")}</td>
                                    <td className={"py-2"}>
                                        <Go to={alarm.href} variant={"A"} className={"astro-link text-[#e8e4d8]"}>
                                            {alarm.name}
                                        </Go>
                                        <span className={"block text-[10px] text-[#9a9686]"}>{alarm.list}</span>
                                    </td>
                                    <td className={"py-2 text-right text-[#8fc7d9]"}>
                                        {alarm.priceCents === null ? "—" : euro(alarm.priceCents)}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                <div className={"arc-rise astro-plate p-5"} style={{ ["--i" as string]: 4 }}>
                    <div className={"flex items-baseline justify-between"}>
                        <h3 className={"astro-caps text-xl text-[#e6cf93]"}>Gewölbe</h3>
                        <span className={"astro-label"}>Sammlungen</span>
                    </div>
                    <table className={"astro-mono mt-3 w-full text-xs"}>
                        <tbody>
                            {home.collections.map((collection) => (
                                <tr key={collection.id} className={"astro-row border-t border-[#b89b5e]/15"}>
                                    <td className={"py-2"}>
                                        <Go to={collection.href} variant={"A"} className={"astro-link text-[#e8e4d8]"}>
                                            {collection.name}
                                        </Go>
                                    </td>
                                    <td className={"py-2 text-right text-[#9a9686]"}>{count(collection.cards)}</td>
                                    <td className={"py-2 text-right"}>{euro(collection.valueCents)}</td>
                                </tr>
                            ))}
                            <tr className={"border-t border-[#b89b5e]/50"}>
                                <td className={"py-2 text-[#b89b5e]"}>Σ</td>
                                <td className={"py-2 text-right"}>{count(home.cards)}</td>
                                <td className={"py-2 text-right text-[#e6cf93]"}>{euro(home.valueCents)}</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </section>

            {home.fresh.length > 0 && (
                <section className={"mx-auto mt-14 max-w-6xl px-4"}>
                    <div className={"flex items-baseline gap-4"}>
                        <h3 className={"astro-caps text-xl text-[#e6cf93]"}>Neue Sterne</h3>
                        <div className={"astro-rule flex-1"} />
                        <Go to={"/global/decks"} variant={"A"} className={"astro-label astro-link"}>
                            alle →
                        </Go>
                    </div>
                    <div className={"astro-scroll mt-4 flex snap-x gap-4 overflow-x-auto pb-3"}>
                        {home.fresh.map((deck, i) => (
                            <Go
                                key={deck.id}
                                to={deck.href}
                                variant={"A"}
                                className={"arc-rise group astro-plate w-56 shrink-0 snap-start p-3"}
                                style={{ ["--i" as string]: i + 5 }}
                            >
                                <div
                                    className={
                                        "relative mx-auto size-32 overflow-hidden rounded-full border border-[#b89b5e]/60"
                                    }
                                >
                                    {deck.art && (
                                        <img
                                            src={deck.art}
                                            alt={""}
                                            className={
                                                "astro-art size-full object-cover transition duration-700 group-hover:scale-110"
                                            }
                                        />
                                    )}
                                    <Sigil
                                        seed={deck.name}
                                        size={"100%"}
                                        className={
                                            "absolute inset-0 text-[#e6cf93] opacity-0 transition group-hover:opacity-80"
                                        }
                                    />
                                </div>
                                <p className={"astro-caps mt-3 truncate text-center text-lg"}>{deck.name}</p>
                                <p
                                    className={
                                        "astro-mono flex items-center justify-center gap-2 text-[10px] text-[#9a9686]"
                                    }
                                >
                                    <span>{deck.owner ?? "—"}</span>
                                    <Mana symbols={deck.colors} className={"size-3"} />
                                </p>
                            </Go>
                        ))}
                    </div>
                </section>
            )}
        </div>
    );
}
