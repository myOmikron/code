// PROTOTYPE — throwaway. School B, Grimoire: the home page as an open book.
// Verso: the greeting and the deck closest to done as an illustrated plate.
// Recto: the table of contents of every deck, the collections as a ledger and
// the watch-list alarms as rubrics in the margin.
// The few leaves the Grimoire pages share (construction lines, running head,
// thumb index, roman numerals) live here too and are exported.
import { useRouterState } from "@tanstack/react-router";
import { count, euro, share } from "../data";
import type { ArcanaDeck, ArcanaHome } from "../data";
import { Go, SECTIONS, Sigil, runes } from "../sigil";
import "./grimoire.css";

/** Every link of this school keeps it */
export const V = "B";

/** 87 → "lxxxvii"; 0 → "nulla" */
export function roman(value: number, upper = false) {
    if (value <= 0) return "nulla";
    const table: Array<[number, string]> = [
        [1000, "m"],
        [900, "cm"],
        [500, "d"],
        [400, "cd"],
        [100, "c"],
        [90, "xc"],
        [50, "l"],
        [40, "xl"],
        [10, "x"],
        [9, "ix"],
        [5, "v"],
        [4, "iv"],
        [1, "i"],
    ];
    let rest = Math.floor(value);
    let out = "";
    for (const [n, glyph] of table)
        while (rest >= n) {
            out += glyph;
            rest -= n;
        }
    return upper ? out.toUpperCase() : out;
}

/**
 * The geometer's lines the leaf was laid out with: a vesica, the circle through
 * it, a ruled baseline, a hexagon below — drawn faintly, drawing themselves once.
 */
export function Construction({ flip = false, dense = false }: { flip?: boolean; dense?: boolean }) {
    const hex = Array.from({ length: 6 }, (_, i) => {
        const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
        return `${300 + Math.cos(a) * 96},${690 + Math.sin(a) * 96}`;
    }).join(" ");
    const label = { fontSize: 13, fontStyle: "italic", fill: "currentColor", stroke: "none" } as const;
    return (
        <svg
            className={"gri-construction"}
            viewBox={"0 0 600 820"}
            preserveAspectRatio={"xMidYMid slice"}
            fill={"none"}
            stroke={"currentColor"}
            strokeWidth={0.7}
            aria-hidden={true}
            style={flip ? { transform: "scaleX(-1)" } : undefined}
        >
            <line className={"gri-draw"} x1={0} y1={360} x2={600} y2={360} />
            <line className={"gri-draw"} x1={300} y1={20} x2={300} y2={800} style={{ ["--i" as string]: 1 }} />
            <circle className={"gri-draw"} cx={220} cy={360} r={180} style={{ ["--i" as string]: 2 }} />
            <circle className={"gri-draw"} cx={380} cy={360} r={180} style={{ ["--i" as string]: 3 }} />
            <circle className={"gri-draw"} cx={300} cy={360} r={262} opacity={0.6} style={{ ["--i" as string]: 4 }} />
            <polygon className={"gri-draw"} points={"300,199 220,360 380,360"} style={{ ["--i" as string]: 5 }} />
            <polygon className={"gri-draw"} points={"300,521 220,360 380,360"} style={{ ["--i" as string]: 5 }} />
            {dense && (
                <>
                    <circle className={"gri-draw"} cx={300} cy={360} r={80} style={{ ["--i" as string]: 6 }} />
                    <line className={"gri-draw"} x1={38} y1={98} x2={562} y2={622} opacity={0.5} />
                    <line className={"gri-draw"} x1={562} y1={98} x2={38} y2={622} opacity={0.5} />
                </>
            )}
            <circle className={"gri-draw"} cx={300} cy={690} r={96} style={{ ["--i" as string]: 7 }} />
            <polygon className={"gri-draw"} points={hex} style={{ ["--i" as string]: 8 }} />
            {/* compass prick marks and their letters */}
            {[
                [220, 360, "a"],
                [380, 360, "b"],
                [300, 199, "c"],
                [300, 521, "d"],
                [300, 594, "e"],
            ].map(([x, y, letter]) => (
                <g key={letter}>
                    <circle cx={x} cy={y} r={2.2} fill={"currentColor"} stroke={"none"} />
                    <text x={(x as number) + 7} y={(y as number) - 6} {...label}>
                        {letter}
                    </text>
                </g>
            ))}
            <path className={"gri-draw"} d={"M 120 120 A 40 40 0 0 1 160 80"} />
            <path className={"gri-draw"} d={"M 470 760 A 30 30 0 0 1 500 730"} />
        </svg>
    );
}

/** The running head: the book's title and, below `lg`, the sections */
export function RunningHead({ title, folio }: { title: string; folio: string }) {
    const path = useRouterState({ select: (state) => state.location.pathname });
    return (
        <header
            className={
                "relative z-10 mx-auto flex max-w-6xl flex-wrap items-baseline gap-x-6 gap-y-2 px-4 pt-6 pb-4 sm:px-8"
            }
        >
            <Go to={"/home"} variant={V} className={"gri-sc text-lg tracking-widest"}>
                <span className={"gri-rubric"}>ᛒ</span> Liber Decorum
            </Go>
            <span className={"gri-soft italic"}>{title}</span>
            <nav className={"gri-nav gri-sc flex flex-wrap gap-x-4 gap-y-1 text-[0.95rem] lg:hidden"}>
                {SECTIONS.map((section) => (
                    <Go key={section.to} to={section.to} variant={V} on={path.startsWith(section.to)}>
                        {section.label}
                    </Go>
                ))}
            </nav>
            <span className={"gri-faint ml-auto italic"}>{folio}</span>
        </header>
    );
}

/** Tabs cut into the book's edge, one per section */
export function ThumbIndex() {
    const path = useRouterState({ select: (state) => state.location.pathname });
    return (
        <nav className={"fixed top-28 right-0 z-30 hidden flex-col gap-1.5 lg:flex"} aria-label={"Bereiche"}>
            {SECTIONS.map((section) => (
                <Go
                    key={section.to}
                    to={section.to}
                    variant={V}
                    on={path.startsWith(section.to)}
                    className={"gri-thumb gri-sc text-sm"}
                >
                    <span className={"w-4 text-center text-base"}>{section.rune}</span>
                    <span>{section.label}</span>
                </Go>
            ))}
        </nav>
    );
}

/** The commander inside a compass construction: circle, pentagon, lettered points */
export function Plate({ deck, size = 300 }: { deck: ArcanaDeck; size?: number }) {
    const id = `gri-plate-${deck.id.replace(/[^a-zA-Z0-9]/g, "")}`;
    const points = Array.from({ length: 5 }, (_, i) => {
        const a = -Math.PI / 2 + (i / 5) * Math.PI * 2;
        return [50 + Math.cos(a) * 44, 50 + Math.sin(a) * 44] as const;
    });
    const star = [0, 2, 4, 1, 3].map((i) => points[i].join(",")).join(" ");
    return (
        <svg viewBox={"0 0 100 100"} width={size} height={size} className={"max-w-full"} aria-hidden={true}>
            <defs>
                <clipPath id={id}>
                    <circle cx={50} cy={50} r={30} />
                </clipPath>
            </defs>
            <g fill={"none"} stroke={"var(--faint)"} strokeWidth={0.25}>
                <rect className={"gri-draw"} x={4} y={4} width={92} height={92} />
                <line className={"gri-draw"} x1={50} y1={0} x2={50} y2={100} />
                <line className={"gri-draw"} x1={0} y1={50} x2={100} y2={50} />
                <polygon className={"gri-draw"} points={star} />
            </g>
            {deck.art && (
                <image
                    href={deck.art}
                    x={20}
                    y={20}
                    width={60}
                    height={60}
                    preserveAspectRatio={"xMidYMid slice"}
                    clipPath={`url(#${id})`}
                    style={{ filter: "sepia(0.4) contrast(1.05) saturate(0.85)" }}
                />
            )}
            <g fill={"none"} stroke={"var(--ink)"}>
                <circle cx={50} cy={50} r={44} strokeWidth={0.5} className={"gri-draw"} />
                <circle cx={50} cy={50} r={30.5} strokeWidth={0.9} />
                <circle cx={50} cy={50} r={32} strokeWidth={0.25} />
                <polygon points={points.map((p) => p.join(",")).join(" ")} strokeWidth={0.45} className={"gri-draw"} />
            </g>
            {points.map(([x, y], i) => (
                <g key={i}>
                    <circle cx={x} cy={y} r={1.1} fill={"var(--rubric)"} />
                    <text
                        x={x + (x > 50 ? 2.4 : -4.4)}
                        y={y + (y > 50 ? 4.4 : -1.6)}
                        fontSize={4}
                        fontStyle={"italic"}
                        fill={"var(--ink-soft)"}
                    >
                        {"abcde"[i]}
                    </text>
                </g>
            ))}
            <path id={`${id}-arc`} d={"M 14 50 A 36 36 0 0 1 86 50"} fill={"none"} />
            <text fontSize={3.4} fill={"var(--ink-soft)"} letterSpacing={0.6}>
                <textPath href={`#${id}-arc`} startOffset={"50%"} textAnchor={"middle"}>
                    {runes(deck.name)}
                </textPath>
            </text>
        </svg>
    );
}

/** A ruled line with a tick per tenth, inked up to how far the deck is */
export function Progress({ deck }: { deck: ArcanaDeck }) {
    const done = share(deck);
    return (
        <svg viewBox={"0 0 200 10"} className={"h-3 w-full"} aria-hidden={true}>
            <line x1={0} y1={5} x2={200} y2={5} stroke={"var(--faint)"} strokeWidth={0.6} />
            {Array.from({ length: 11 }, (_, i) => (
                <line
                    key={i}
                    x1={i * 20}
                    y1={i % 5 === 0 ? 0 : 2.5}
                    x2={i * 20}
                    y2={i % 5 === 0 ? 10 : 7.5}
                    stroke={"var(--faint)"}
                    strokeWidth={0.6}
                />
            ))}
            <line x1={0} y1={5} x2={200 * done} y2={5} stroke={"var(--rubric)"} strokeWidth={2} />
            <circle cx={200 * done} cy={5} r={2.4} fill={"var(--rubric)"} />
        </svg>
    );
}

export const leaves = (deck: ArcanaDeck) =>
    deck.target ? `${roman(deck.cards)} von ${roman(deck.target)} Blättern` : `${roman(deck.cards)} Blätter`;

export function GrimoireHome({ home }: { home: ArcanaHome }) {
    const lead = home.lead;
    const contents = home.decks.slice(0, 12);

    return (
        <div className={"gri pb-24"}>
            <RunningHead title={`für ${home.name}`} folio={"fol. i"} />
            <ThumbIndex />

            <main className={"gri-book gri-leaf mx-auto grid max-w-6xl lg:w-[calc(100%-6rem)] lg:grid-cols-2"}>
                {/* ───────────── Verso ───────────── */}
                <section className={"relative overflow-hidden px-6 pt-10 pb-16 sm:px-12"}>
                    <Construction />
                    <div className={"relative"}>
                        <p className={"gri-sc gri-rubric mb-3 text-sm tracking-[0.3em]"}>Incipit</p>
                        <p className={"gri-drop text-xl leading-relaxed"}>
                            Willkommen zurück, {home.name}. In diesem Buche verzeichnet sind {count(home.decks.length)}{" "}
                            Decks, {count(home.cards)} Karten in Eurer Sammlung, geschätzt auf {euro(home.valueCents)}.
                            {home.alarms.length > 0 && (
                                <>
                                    {" "}
                                    <span className={"gri-rubric"}>
                                        {home.alarms.length === 1
                                            ? "Ein Preis hat sich geregt."
                                            : `${count(home.alarms.length)} Preise haben sich geregt.`}
                                    </span>
                                </>
                            )}
                        </p>

                        {lead && (
                            <figure className={"mt-10 flex flex-col items-center text-center"}>
                                <Go to={lead.href} variant={V} className={"block"} title={`${lead.name} aufschlagen`}>
                                    <Plate deck={lead} size={320} />
                                </Go>
                                <figcaption className={"mt-3 max-w-sm"}>
                                    <span className={"gri-sc gri-rubric text-sm tracking-[0.25em]"}>Tafel I</span>
                                    <span className={"gri-sc mt-1 block text-2xl"}>{lead.name}</span>
                                    {lead.commander && (
                                        <span className={"gri-soft block italic"}>geführt von {lead.commander}</span>
                                    )}
                                    <span className={"mt-3 block text-sm italic"}>{leaves(lead)}</span>
                                    <span className={"mx-auto mt-1 block w-56"}>
                                        <Progress deck={lead} />
                                    </span>
                                    <Go
                                        to={lead.href}
                                        variant={V}
                                        className={
                                            "gri-sc gri-rubric mt-4 inline-block border-b border-current pb-0.5 tracking-widest"
                                        }
                                    >
                                        Weiterschreiben ›
                                    </Go>
                                </figcaption>
                            </figure>
                        )}
                    </div>
                    <p className={"gri-faint absolute bottom-5 left-6 italic sm:left-12"}>fol. i v</p>
                </section>

                {/* ───────────── Recto ───────────── */}
                <section className={"relative overflow-hidden px-6 pt-10 pb-16 sm:px-12"}>
                    <Construction flip dense />
                    <div className={"relative"}>
                        <h2 className={"gri-sc mb-1 text-center text-3xl tracking-[0.2em]"}>
                            <span className={"gri-rubric"}>I</span>nhalt
                        </h2>
                        <p className={"gri-faint mb-6 text-center text-sm italic"}>der Decks, nach Fortschritt</p>

                        <ol className={"space-y-1.5"}>
                            {contents.map((deck, i) => (
                                <li key={deck.id} className={"arc-rise"} style={{ ["--i" as string]: i }}>
                                    <Go
                                        to={deck.href}
                                        variant={V}
                                        className={"gri-entry flex items-baseline gap-2 rounded-sm px-1 py-0.5"}
                                    >
                                        <span className={"gri-rubric gri-sc w-9 shrink-0 text-right text-sm"}>
                                            {roman(i + 1, true)}.
                                        </span>
                                        <Sigil
                                            seed={deck.name}
                                            size={18}
                                            className={"shrink-0 self-center text-[var(--ink-soft)]"}
                                            stroke={2.4}
                                        />
                                        <span className={"gri-entry-name gri-sc min-w-0 truncate"}>{deck.name}</span>
                                        <span className={"gri-leader"} />
                                        <span className={"shrink-0 tabular-nums"}>
                                            {deck.cards}
                                            {deck.target ? <span className={"gri-faint"}>/{deck.target}</span> : null}
                                        </span>
                                    </Go>
                                </li>
                            ))}
                        </ol>
                        {home.decks.length > contents.length && (
                            <Go to={"/decks"} variant={V} className={"gri-soft mt-2 block text-right italic"}>
                                und {home.decks.length - contents.length} weitere im Register ›
                            </Go>
                        )}
                        {home.decks.length === 0 && (
                            <p className={"gri-soft italic"}>Noch ist kein Deck verzeichnet. Die Seite wartet.</p>
                        )}

                        <div className={"mt-10 grid gap-8 sm:grid-cols-[1fr_11rem]"}>
                            <div>
                                <h3 className={"gri-sc mb-2 text-lg tracking-widest"}>
                                    <span className={"gri-rubric"}>❧</span> Schatzkammer
                                </h3>
                                <table className={"w-full text-[1rem]"}>
                                    <tbody>
                                        {home.collections.map((collection) => (
                                            <tr key={collection.id} className={"border-b border-[rgb(29_26_22/0.15)]"}>
                                                <td className={"py-1"}>
                                                    <Go
                                                        to={collection.href}
                                                        variant={V}
                                                        className={"hover:text-[var(--rubric)]"}
                                                    >
                                                        {collection.name}
                                                    </Go>
                                                </td>
                                                <td className={"gri-soft py-1 text-right italic"}>
                                                    {count(collection.cards)} Kt.
                                                </td>
                                                <td className={"py-1 pl-3 text-right"}>
                                                    {euro(collection.valueCents)}
                                                </td>
                                            </tr>
                                        ))}
                                        <tr>
                                            <td className={"gri-sc pt-1.5"}>Summa</td>
                                            <td className={"gri-soft pt-1.5 text-right italic"}>
                                                {count(home.cards)} Kt.
                                            </td>
                                            <td className={"gri-rubric pt-1.5 pl-3 text-right"}>
                                                {euro(home.valueCents)}
                                            </td>
                                        </tr>
                                    </tbody>
                                </table>

                                {home.fresh.length > 0 && (
                                    <>
                                        <h3 className={"gri-sc mt-8 mb-2 text-lg tracking-widest"}>
                                            <span className={"gri-rubric"}>❧</span> Aus fremden Händen
                                        </h3>
                                        <ul className={"space-y-1"}>
                                            {home.fresh.map((deck) => (
                                                <li key={deck.id}>
                                                    <Go
                                                        to={deck.href}
                                                        variant={V}
                                                        className={
                                                            "gri-entry flex items-baseline gap-2 rounded-sm px-1"
                                                        }
                                                    >
                                                        <span className={"gri-entry-name min-w-0 truncate"}>
                                                            {deck.name}
                                                        </span>
                                                        <span className={"gri-leader"} />
                                                        <span className={"gri-soft shrink-0 italic"}>{deck.owner}</span>
                                                    </Go>
                                                </li>
                                            ))}
                                        </ul>
                                    </>
                                )}
                            </div>

                            {/* Marginal rubrics: the alarms, as a scribe's notes in red */}
                            <aside
                                className={
                                    "gri-rubric border-l border-[rgb(179_38_30/0.35)] pl-3 text-[0.95rem] italic"
                                }
                            >
                                <p className={"gri-sc mb-2 text-sm tracking-[0.2em] not-italic"}>Nota bene</p>
                                {home.alarms.length === 0 && <p className={"gri-soft"}>Keine Preise geregt.</p>}
                                {home.alarms.map((alarm) => (
                                    <Go
                                        key={alarm.id}
                                        to={alarm.href}
                                        variant={V}
                                        className={"mb-2 block leading-snug hover:underline"}
                                    >
                                        {alarm.name}
                                        {alarm.priceCents !== null && <> — nun {euro(alarm.priceCents)}</>}
                                        <span className={"gri-faint block text-xs"}>aus „{alarm.list}“</span>
                                    </Go>
                                ))}
                            </aside>
                        </div>
                    </div>
                    <p className={"gri-faint absolute right-6 bottom-5 italic sm:right-12"}>fol. ii r</p>
                </section>
            </main>
        </div>
    );
}
