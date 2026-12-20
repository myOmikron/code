// PROTOTYPE — throwaway. School A · Astrolabium, the deck list as a polar star chart:
// sectors are formats, the distance from the hub is how far a deck is built,
// shelves are drawn as constellations.
import { useMemo, useState } from "react";
import "./astrolabium.css";
import { count, euro, share } from "../data";
import type { ArcanaDeck, ArcanaDecks } from "../data";
import { Go, Mana, Sigil, runes } from "../sigil";
import { AstroNav, Ticks, arc, polar } from "./home";

const SIZE = 720;
const C = SIZE / 2;
const INNER = 70;
const OUTER = 300;

const SORTS = {
    name: { label: "Name", by: (a: ArcanaDeck, b: ArcanaDeck) => a.name.localeCompare(b.name) },
    share: { label: "Fortschritt", by: (a: ArcanaDeck, b: ArcanaDeck) => share(b) - share(a) },
    cards: { label: "Karten", by: (a: ArcanaDeck, b: ArcanaDeck) => b.cards - a.cards },
    value: { label: "Wert", by: (a: ArcanaDeck, b: ArcanaDeck) => b.priceCents - a.priceCents },
} as const;
type Sort = keyof typeof SORTS;

/** Where on the chart each deck stands */
function chart(decks: Array<ArcanaDeck>, formats: Array<string>) {
    const width = 360 / Math.max(1, formats.length);
    const most = Math.max(1, ...decks.map((deck) => deck.cards));
    const placed = new Map<string, { x: number; y: number; size: number; angle: number }>();
    formats.forEach((format, f) => {
        const of = decks.filter((deck) => deck.format === format);
        of.forEach((deck, i) => {
            const angle = f * width + ((i + 0.5) / of.length) * width;
            const radius = INNER + share(deck) * (OUTER - INNER - 14);
            const [x, y] = polar(C, C, radius, angle);
            placed.set(deck.id, { x, y, size: 3 + (deck.cards / most) * 6, angle });
        });
    });
    return { placed, width };
}

export function AstroDecks({ decks }: { decks: ArcanaDecks }) {
    const [query, setQuery] = useState("");
    const [sort, setSort] = useState<Sort>("share");
    const [focused, setFocused] = useState<ArcanaDeck | null>(null);

    const shown = useMemo(() => {
        const needle = query.trim().toLowerCase();
        return decks.decks.filter(
            (deck) =>
                needle === "" ||
                deck.name.toLowerCase().includes(needle) ||
                (deck.commander ?? "").toLowerCase().includes(needle) ||
                deck.format.toLowerCase().includes(needle),
        );
    }, [decks.decks, query]);
    const { placed, width } = chart(decks.decks, decks.formats);
    const visible = new Set(shown.map((deck) => deck.id));
    const current = focused ?? shown[0] ?? null;

    return (
        <div className={"astro pb-28"}>
            <header className={"mx-auto flex max-w-7xl flex-col items-center gap-4 px-4 pt-6"}>
                <AstroNav here={"/decks"} />
                <div className={"astro-rule w-full"} />
                <div className={"flex w-full flex-wrap items-end justify-between gap-4"}>
                    <div>
                        <p className={"astro-label"}>Sternkarte</p>
                        <h1 className={"astro-caps text-4xl text-[#e6cf93]"}>Deine Decks</h1>
                    </div>
                    <p className={"astro-mono text-xs text-[#9a9686]"}>
                        {decks.decks.length} Sterne · {count(decks.cards)} Karten · {euro(decks.valueCents)}
                    </p>
                </div>
            </header>

            <main className={"mx-auto mt-6 grid max-w-7xl gap-8 px-4 lg:grid-cols-[minmax(0,1fr)_22rem]"}>
                <section className={"relative"}>
                    <svg
                        viewBox={`0 0 ${SIZE} ${SIZE}`}
                        className={"mx-auto block w-full max-w-[760px]"}
                        role={"img"}
                        aria-label={"Sternkarte der Decks"}
                    >
                        <defs>
                            {decks.formats.map((format, f) => (
                                <path
                                    key={format}
                                    id={`astro-sector-${f}`}
                                    d={arc(C, C, OUTER + 26, f * width + 2, (f + 1) * width - 2)}
                                />
                            ))}
                        </defs>

                        <g style={{ color: "#b89b5e" }}>
                            <circle
                                cx={C}
                                cy={C}
                                r={OUTER + 40}
                                fill={"none"}
                                stroke={"currentColor"}
                                strokeWidth={1}
                            />
                            <Ticks cx={C} cy={C} r={OUTER + 40} length={10} />
                            {/* completion rings: a quarter, half, three quarters, done */}
                            {[0.25, 0.5, 0.75, 1].map((ring) => {
                                const r = INNER + ring * (OUTER - INNER - 14);
                                return (
                                    <g key={ring}>
                                        <circle
                                            cx={C}
                                            cy={C}
                                            r={r}
                                            fill={"none"}
                                            stroke={"currentColor"}
                                            strokeWidth={ring === 1 ? 0.9 : 0.4}
                                            strokeDasharray={ring === 1 ? undefined : "2 5"}
                                            opacity={0.7}
                                        />
                                        <text
                                            x={C + 4}
                                            y={C - r - 3}
                                            fontSize={8}
                                            fill={"currentColor"}
                                            className={"astro-mono"}
                                            opacity={0.8}
                                        >
                                            {ring * 100}%
                                        </text>
                                    </g>
                                );
                            })}
                            <circle
                                cx={C}
                                cy={C}
                                r={INNER - 6}
                                fill={"#070b17"}
                                stroke={"currentColor"}
                                strokeWidth={0.8}
                            />
                            {/* sector spokes and names */}
                            {decks.formats.map((format, f) => {
                                const [x, y] = polar(C, C, OUTER + 40, f * width);
                                const [x0, y0] = polar(C, C, INNER - 6, f * width);
                                return (
                                    <g key={format}>
                                        <line
                                            x1={x0}
                                            y1={y0}
                                            x2={x}
                                            y2={y}
                                            stroke={"currentColor"}
                                            strokeWidth={0.6}
                                            opacity={0.6}
                                        />
                                        <text fontSize={13} fill={"#e6cf93"} className={"astro-caps"} letterSpacing={3}>
                                            <textPath
                                                href={`#astro-sector-${f}`}
                                                startOffset={"50%"}
                                                textAnchor={"middle"}
                                            >
                                                {format}
                                            </textPath>
                                        </text>
                                    </g>
                                );
                            })}
                        </g>

                        {/* a slow rune band inside the hub */}
                        <g transform={`translate(${C - 55} ${C - 55})`} style={{ color: "#b89b5e" }}>
                            <g className={"arc-turn"} style={{ ["--arc-turn" as string]: "300s" }}>
                                <Sigil seed={"Sternkarte"} size={110} stroke={0.8} ring />
                            </g>
                        </g>

                        {/* shelves as constellations */}
                        {decks.shelves.map((shelf) => {
                            const points = shelf.decks
                                .map((deck) => placed.get(deck.id))
                                .filter((point) => point !== undefined)
                                .sort((a, b) => a.angle - b.angle);
                            if (points.length < 2) return null;
                            return (
                                <polyline
                                    key={shelf.name}
                                    points={points.map((p) => `${p.x},${p.y}`).join(" ")}
                                    fill={"none"}
                                    stroke={"#8fc7d9"}
                                    strokeWidth={0.7}
                                    strokeDasharray={"4 3"}
                                    opacity={0.45}
                                />
                            );
                        })}

                        {decks.decks.map((deck) => {
                            const at = placed.get(deck.id)!;
                            const lit = visible.has(deck.id);
                            const on = current?.id === deck.id;
                            return (
                                <g
                                    key={deck.id}
                                    className={"astro-star"}
                                    data-on={on}
                                    opacity={lit ? 1 : 0.15}
                                    tabIndex={lit ? 0 : -1}
                                    role={"button"}
                                    aria-label={deck.name}
                                    onMouseEnter={() => setFocused(deck)}
                                    onFocus={() => setFocused(deck)}
                                >
                                    <title>{deck.name}</title>
                                    <circle
                                        cx={at.x}
                                        cy={at.y}
                                        r={at.size * 2.4}
                                        fill={"#e6cf93"}
                                        opacity={on ? 0.2 : 0.06}
                                    />
                                    <circle
                                        cx={at.x}
                                        cy={at.y}
                                        r={at.size * 0.7}
                                        fill={share(deck) < 1 ? "#8fc7d9" : "#e8e4d8"}
                                    />
                                    <path
                                        d={`M${at.x},${at.y - at.size * 1.7} V${at.y + at.size * 1.7} M${at.x - at.size * 1.7},${at.y} H${at.x + at.size * 1.7}`}
                                        stroke={share(deck) < 1 ? "#8fc7d9" : "#e8e4d8"}
                                        strokeWidth={0.7}
                                    />
                                    {on && (
                                        <circle
                                            cx={at.x}
                                            cy={at.y}
                                            r={at.size * 2.8}
                                            fill={"none"}
                                            stroke={"#e6cf93"}
                                            strokeWidth={0.8}
                                        />
                                    )}
                                </g>
                            );
                        })}
                    </svg>

                    {/* the readout under the chart on narrow screens, floating on wide ones */}
                    {current && (
                        <aside
                            key={current.id}
                            className={
                                "arc-rise astro-plate mx-auto mt-4 max-w-sm p-4 xl:absolute xl:top-2 xl:left-0 xl:mt-0 xl:w-64"
                            }
                        >
                            <div className={"relative h-28 overflow-hidden"}>
                                {current.art && (
                                    <img
                                        src={current.art}
                                        alt={""}
                                        className={"astro-art size-full object-cover opacity-80"}
                                    />
                                )}
                                <div className={"absolute inset-0 bg-gradient-to-t from-[#070b17] to-transparent"} />
                                <Sigil
                                    seed={current.name}
                                    colors={current.colors}
                                    size={56}
                                    className={"absolute -bottom-1 left-2 text-[#e6cf93]"}
                                />
                            </div>
                            <h2 className={"astro-caps mt-2 text-xl leading-tight"}>{current.name}</h2>
                            <p className={"text-xs tracking-[0.25em] text-[#b89b5e]"}>{runes(current.name)}</p>
                            <p className={"mt-1 text-sm text-[#9a9686] italic"}>
                                {current.commander ?? current.format}
                            </p>
                            <dl className={"astro-mono mt-3 grid grid-cols-2 gap-y-1 text-xs"}>
                                <dt className={"text-[#9a9686]"}>Karten</dt>
                                <dd className={"text-right"}>
                                    {current.cards}
                                    {current.target ? ` / ${current.target}` : ""}
                                </dd>
                                <dt className={"text-[#9a9686]"}>Wert</dt>
                                <dd className={"text-right"}>{euro(current.priceCents)}</dd>
                                <dt className={"text-[#9a9686]"}>Regal</dt>
                                <dd className={"truncate text-right"}>{current.folder ?? "—"}</dd>
                                <dt className={"text-[#9a9686]"}>Farben</dt>
                                <dd className={"text-right"}>
                                    <Mana symbols={current.colors} className={"size-3.5"} />
                                </dd>
                            </dl>
                            <Go
                                to={current.href}
                                variant={"A"}
                                className={
                                    "astro-caps mt-4 block border border-[#b89b5e]/50 py-2 text-center text-[#e6cf93] hover:bg-[#b89b5e]/15"
                                }
                            >
                                Ins Observatorium →
                            </Go>
                        </aside>
                    )}
                </section>

                <aside className={"astro-plate flex max-h-[80vh] flex-col p-4 lg:sticky lg:top-6"}>
                    <input
                        className={"astro-input"}
                        placeholder={"Sterne suchen …"}
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                    />
                    <div className={"mt-3 flex flex-wrap gap-1"}>
                        {(Object.keys(SORTS) as Array<Sort>).map((key) => (
                            <button
                                key={key}
                                onClick={() => setSort(key)}
                                className={`astro-mono px-2 py-1 text-[10px] tracking-widest uppercase ${
                                    sort === key ? "bg-[#b89b5e] text-[#070b17]" : "text-[#9a9686] hover:text-[#e6cf93]"
                                }`}
                            >
                                {SORTS[key].label}
                            </button>
                        ))}
                    </div>
                    <ol className={"astro-scroll mt-3 -mr-2 flex-1 overflow-y-auto pr-2"}>
                        {[...shown].sort(SORTS[sort].by).map((deck) => (
                            <li key={deck.id} onMouseEnter={() => setFocused(deck)}>
                                <Go
                                    to={deck.href}
                                    variant={"A"}
                                    on={current?.id === deck.id}
                                    className={
                                        "astro-row flex items-center gap-3 border-t border-[#b89b5e]/12 px-1 py-2"
                                    }
                                >
                                    <Sigil
                                        seed={deck.name}
                                        size={30}
                                        stroke={1.4}
                                        className={"shrink-0 text-[#b89b5e]"}
                                    />
                                    <span className={"min-w-0 flex-1"}>
                                        <span className={"block truncate text-[1.02rem]"}>{deck.name}</span>
                                        <span className={"astro-mono block text-[10px] text-[#9a9686]"}>
                                            {deck.format} · {euro(deck.priceCents)}
                                        </span>
                                    </span>
                                    <svg
                                        viewBox={"0 0 24 24"}
                                        className={"size-6 shrink-0"}
                                        aria-label={`${Math.round(share(deck) * 100)}%`}
                                    >
                                        <circle
                                            cx={12}
                                            cy={12}
                                            r={9}
                                            fill={"none"}
                                            stroke={"#b89b5e"}
                                            strokeOpacity={0.3}
                                            strokeWidth={2}
                                        />
                                        <path
                                            d={arc(12, 12, 9, 0, Math.max(0.5, share(deck) * 359.9))}
                                            fill={"none"}
                                            stroke={share(deck) < 1 ? "#8fc7d9" : "#e6cf93"}
                                            strokeWidth={2}
                                        />
                                    </svg>
                                </Go>
                            </li>
                        ))}
                        {shown.length === 0 && (
                            <li className={"py-6 text-center text-[#9a9686] italic"}>Kein Stern trägt diesen Namen.</li>
                        )}
                    </ol>
                </aside>
            </main>
        </div>
    );
}
