// PROTOTYPE — throwaway. Round four of the Grimoire: a homepage instead of a book,
// with the construction lines pushed into the background and drawn by quill.
// Three strengths of the same page, from a whisper to a full grimoire:
//   Hauch (B1) — airy vellum, a modern readable layout, faint lines
//   Tinte (B2) — drop caps, marginalia, sigils, rubrics, inked dividers
//   Bann  (B3) — stained parchment, a summoning circle behind the hero, a wax
//                seal, handwritten notes, runes in the margins
// Decks read as spells: a sigil, ingredients (the colours) and a cost.
import { useRouterState } from "@tanstack/react-router";
import { count, euro, share } from "../data";
import type { ArcanaDeck, ArcanaHome } from "../data";
import { Go, Mana, SECTIONS, Sigil, runes } from "../sigil";
import "./grimoire.css";
import { Plate, Progress, leaves, roman } from "./home";
import { QuillArrow, QuillField, QuillRule, SummoningCircle } from "./quill";

const usePath = () => useRouterState({ select: (state) => state.location.pathname });

const missing = (deck: ArcanaDeck) => (deck.target ? Math.max(0, deck.target - deck.cards) : 0);

export type Tone = "hauch" | "tinte" | "bann";

/**
 * The commander's card, the face of a deck: the full card where there is one,
 * else the art in a card's frame, else the deck's sigil. Each strength mounts it
 * differently — a clean thumbnail, a plate tipped in with an ink frame, a card
 * pinned onto the parchment with a drop of wax.
 */
export function FaceCard({
    deck,
    tone,
    className = "w-12",
    tilt = 0,
    eager = false,
}: {
    deck: ArcanaDeck;
    tone: Tone;
    className?: string;
    /** Degrees the card is turned, for the pinned look */
    tilt?: number;
    eager?: boolean;
}) {
    const src = deck.card ?? deck.art;
    return (
        <span
            className={`gri-face gri-face-${tone} ${/\babsolute\b/.test(className) ? "" : "relative"} block shrink-0 ${className}`}
            style={tone === "bann" ? { transform: `rotate(${tilt}deg)` } : undefined}
        >
            <span className={"gri-face-card block aspect-[63/88] overflow-hidden"}>
                {src ? (
                    <img
                        src={src}
                        alt={deck.commander ?? deck.name}
                        loading={eager ? "eager" : "lazy"}
                        className={`h-full w-full ${deck.card ? "object-cover" : "object-cover object-[center_30%]"}`}
                    />
                ) : (
                    <span className={"grid h-full w-full place-items-center text-[var(--ink-soft)]"}>
                        <Sigil seed={deck.name} colors={deck.colors} size={"70%"} />
                    </span>
                )}
            </span>
        </span>
    );
}

/** The site's top bar: wordmark and sections */
export function TopBar({ tone }: { tone: Tone }) {
    const path = usePath();
    return (
        <header className={"relative z-10 mx-auto max-w-6xl px-4 pt-5 sm:px-8"}>
            <div
                className={
                    tone === "tinte"
                        ? "flex flex-col items-center gap-2 text-center"
                        : "flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2"
                }
            >
                <Go to={"/home"} className={"gri-sc text-xl tracking-[0.18em]"}>
                    {tone !== "hauch" && <span className={"gri-rubric mr-1"}>ᛒ</span>}
                    Liber Decorum
                </Go>
                <nav className={"gri-sc flex flex-wrap gap-x-5 gap-y-1 text-[0.95rem]"}>
                    {SECTIONS.map((section) => (
                        <Go
                            key={section.to}
                            to={section.to}
                            on={path.startsWith(section.to)}
                            className={"gri-link inline-flex items-baseline gap-1"}
                        >
                            {tone === "bann" && <span className={"gri-faint text-sm"}>{section.rune}</span>}
                            {section.label}
                        </Go>
                    ))}
                </nav>
            </div>
            {tone === "hauch" ? (
                <div className={"mt-4 h-px bg-[rgb(29_26_22/0.14)]"} />
            ) : (
                <QuillRule seed={`top-${tone}`} className={"mt-3 h-2.5 w-full text-[var(--ink)] opacity-70"} />
            )}
        </header>
    );
}

/** A deck as an entry in the book of spells: sigil, name, caster, ingredients, cost */
function Spell({ deck, tone, index }: { deck: ArcanaDeck; tone: Tone; index: number }) {
    return (
        <Go
            to={deck.href}
            className={"gri-row arc-rise flex items-center gap-3 rounded-sm px-2 py-2.5 sm:gap-4"}
            style={{ ["--i" as string]: index }}
        >
            <FaceCard
                deck={deck}
                tone={tone}
                className={tone === "hauch" ? "w-11" : tone === "tinte" ? "w-14" : "w-16"}
                tilt={index % 2 === 0 ? -2.5 : 2}
            />
            <span className={"min-w-0 flex-1"}>
                <span className={"flex items-baseline gap-2"}>
                    {tone !== "hauch" && (
                        <Sigil
                            seed={deck.name}
                            colors={deck.colors}
                            size={18}
                            stroke={1.4}
                            className={"shrink-0 self-center text-[var(--ink-soft)]"}
                        />
                    )}
                    <span className={"gri-row-name gri-sc truncate text-lg"}>{deck.name}</span>
                    <span className={"gri-leader hidden sm:block"} />
                    <span className={"shrink-0 tabular-nums"}>{euro(deck.priceCents)}</span>
                </span>
                <span className={"gri-soft flex flex-wrap items-center gap-x-3 text-[0.95rem]"}>
                    <span className={"truncate italic"}>{deck.commander ?? deck.format}</span>
                    <Mana symbols={deck.colors} className={"size-3.5"} />
                    <span className={"gri-faint text-sm"}>
                        {tone === "hauch"
                            ? `${deck.cards}${deck.target ? ` / ${deck.target}` : ""} Karten`
                            : leaves(deck)}
                    </span>
                </span>
            </span>
        </Go>
    );
}

function SectionTitle({ tone, kicker, title }: { tone: Tone; kicker: string; title: string }) {
    return (
        <div className={"mb-4"}>
            <p className={`gri-sc text-sm tracking-[0.3em] ${tone === "hauch" ? "gri-faint" : "gri-rubric"}`}>
                {kicker}
            </p>
            <h2 className={"gri-sc text-3xl leading-tight"}>{title}</h2>
            {tone !== "hauch" && (
                <QuillRule seed={title} className={"mt-1 h-2 w-40 text-[var(--ink-soft)] opacity-60"} />
            )}
        </div>
    );
}

function Omens({ home, tone }: { home: ArcanaHome; tone: Tone }) {
    return (
        <section>
            <SectionTitle tone={tone} kicker={"Omina"} title={"Zeichen am Markt"} />
            {home.alarms.length === 0 && (
                <p className={"gri-soft italic"}>Die Sterne schweigen. Kein Preis hat sich geregt.</p>
            )}
            <ul className={"space-y-2"}>
                {home.alarms.map((alarm, i) => (
                    <li key={alarm.id}>
                        <Go to={alarm.href} className={"gri-row flex items-baseline gap-2 rounded-sm px-2 py-1"}>
                            <span className={"gri-rubric"}>{tone === "hauch" ? "•" : "☩"}</span>
                            <span className={"gri-row-name"}>{alarm.name}</span>
                            <span className={"gri-leader"} />
                            <span className={"gri-rubric tabular-nums"}>
                                {alarm.priceCents !== null ? euro(alarm.priceCents) : "—"}
                            </span>
                        </Go>
                        <p className={"gri-faint pl-6 text-sm italic"}>
                            {tone === "bann" ? `${roman(i + 1, true)}. Omen, gesehen in „${alarm.list}“` : alarm.list}
                        </p>
                    </li>
                ))}
            </ul>
        </section>
    );
}

function Treasury({ home, tone }: { home: ArcanaHome; tone: Tone }) {
    return (
        <section>
            <SectionTitle tone={tone} kicker={"Thesaurus"} title={"Schatzkammer"} />
            <ul className={"space-y-1.5"}>
                {home.collections.map((collection) => (
                    <li key={collection.id}>
                        <Go to={collection.href} className={"gri-row flex items-baseline gap-2 rounded-sm px-2 py-1"}>
                            <span className={"gri-row-name"}>{collection.name}</span>
                            <span className={"gri-faint text-sm"}>{count(collection.cards)} Karten</span>
                            <span className={"gri-leader"} />
                            <span className={"tabular-nums"}>{euro(collection.valueCents)}</span>
                        </Go>
                    </li>
                ))}
            </ul>
            <div className={"mt-3 flex items-baseline gap-2 border-t border-[rgb(29_26_22/0.3)] px-2 pt-2"}>
                <span className={"gri-sc"}>Summa</span>
                <span className={"gri-leader"} />
                <span className={"gri-rubric tabular-nums"}>{euro(home.valueCents)}</span>
            </div>
        </section>
    );
}

function Fresh({ home, tone }: { home: ArcanaHome; tone: Tone }) {
    return (
        <section>
            <SectionTitle tone={tone} kicker={"Novae"} title={"Frisch niedergeschrieben"} />
            <div className={"grid grid-cols-2 gap-4 md:grid-cols-4"}>
                {home.fresh.map((deck, i) => (
                    <Go
                        key={deck.id}
                        to={deck.href}
                        className={"gri-plate gri-card group arc-rise block overflow-hidden p-2"}
                        style={{ ["--i" as string]: i }}
                    >
                        <div className={"relative aspect-[4/3] overflow-hidden"}>
                            {deck.art && (
                                <img
                                    src={deck.art}
                                    alt={""}
                                    className={"gri-engrave h-full w-full object-cover"}
                                    loading={"lazy"}
                                />
                            )}
                        </div>
                        <p className={"gri-sc mt-2 truncate group-hover:text-[var(--rubric)]"}>{deck.name}</p>
                        <p className={"gri-faint truncate text-sm italic"}>
                            {deck.owner ? `von ${deck.owner}` : deck.format} · {euro(deck.priceCents)}
                        </p>
                    </Go>
                ))}
            </div>
        </section>
    );
}

function Footer({ tone }: { tone: Tone }) {
    return (
        <footer className={"relative z-10 mx-auto mt-20 max-w-6xl px-4 pb-24 text-center sm:px-8"}>
            {tone === "hauch" ? (
                <div className={"mb-4 h-px bg-[rgb(29_26_22/0.14)]"} />
            ) : (
                <QuillRule seed={`foot-${tone}`} className={"mb-4 h-2.5 w-full text-[var(--ink)] opacity-60"} />
            )}
            <p className={"gri-sc gri-faint tracking-[0.3em]"}>❧ Explicit ❧</p>
            <p className={"gri-faint mt-1 text-sm italic"}>Liber Decorum · geführt für alle, die Karten sammeln</p>
        </footer>
    );
}

// ───────────────────────────── B1 · Hauch ─────────────────────────────

export function GrimoireHomeHauch({ home }: { home: ArcanaHome }) {
    const lead = home.lead;
    return (
        <div className={"gri gri-hauch relative min-h-full overflow-hidden"}>
            <QuillField seed={home.name} opacity={0.07} nib={2.6} letters={false} at={[760, 300]} />
            <TopBar tone={"hauch"} />

            <main className={"relative z-10 mx-auto max-w-6xl px-4 sm:px-8"}>
                {/* Hero */}
                <section className={"grid items-center gap-10 py-14 md:grid-cols-[1.2fr_1fr] md:py-20"}>
                    <div>
                        <p className={"gri-faint gri-sc text-sm tracking-[0.3em]"}>Willkommen zurück</p>
                        <h1 className={"gri-sc mt-2 text-5xl leading-[1.05] sm:text-6xl"}>{home.name}</h1>
                        <p className={"gri-soft mt-5 max-w-lg text-xl italic"}>
                            {home.decks.length} Decks, {count(home.cards)} Karten in deinen Sammlungen, zusammen{" "}
                            {euro(home.valueCents)}.
                        </p>
                        <div className={"mt-7 flex flex-wrap gap-x-6 gap-y-2"}>
                            <Go to={"/decks"} className={"gri-link gri-sc text-lg"}>
                                Zu den Decks →
                            </Go>
                            <Go to={"/scan"} className={"gri-link gri-sc text-lg"}>
                                Karten einlesen →
                            </Go>
                        </div>
                    </div>
                    {lead && (
                        <Go to={lead.href} className={"gri-card gri-plate group block p-5"}>
                            <p className={"gri-faint gri-sc text-sm tracking-[0.25em]"}>Am weitesten</p>
                            <div className={"mt-3 flex items-center gap-4"}>
                                <FaceCard deck={lead} tone={"hauch"} className={"w-28"} eager={true} />
                                <div className={"min-w-0"}>
                                    <p className={"gri-sc truncate text-2xl group-hover:text-[var(--rubric)]"}>
                                        {lead.name}
                                    </p>
                                    <p className={"gri-soft truncate italic"}>{lead.commander}</p>
                                    <p className={"gri-faint text-sm"}>
                                        {lead.cards} von {lead.target ?? "–"} Karten · {euro(lead.priceCents)}
                                    </p>
                                </div>
                            </div>
                            <div className={"mt-4"}>
                                <Progress deck={lead} />
                            </div>
                        </Go>
                    )}
                </section>

                <section className={"py-8"}>
                    <SectionTitle tone={"hauch"} kicker={"Deine Decks"} title={"Was du baust"} />
                    <div className={"grid gap-x-10 md:grid-cols-2"}>
                        {home.decks.slice(0, 10).map((deck, i) => (
                            <Spell key={deck.id} deck={deck} tone={"hauch"} index={i} />
                        ))}
                    </div>
                    <Go to={"/decks"} className={"gri-link gri-soft mt-3 inline-block italic"}>
                        alle {home.decks.length} Decks
                    </Go>
                </section>

                <div className={"grid gap-12 py-10 md:grid-cols-2"}>
                    <Omens home={home} tone={"hauch"} />
                    <Treasury home={home} tone={"hauch"} />
                </div>

                <div className={"py-8"}>
                    <Fresh home={home} tone={"hauch"} />
                </div>
            </main>
            <Footer tone={"hauch"} />
        </div>
    );
}

// ───────────────────────────── B2 · Tinte ─────────────────────────────

export function GrimoireHomeTinte({ home }: { home: ArcanaHome }) {
    const lead = home.lead;
    return (
        <div className={"gri gri-tinte relative min-h-full overflow-hidden"}>
            <TopBar tone={"tinte"} />

            <main className={"relative z-10 mx-auto max-w-6xl px-4 sm:px-8"}>
                {/* Hero: prose with a drop cap, the numbers as marginal notes */}
                <section className={"relative py-12 md:py-16"}>
                    <QuillField seed={home.name} opacity={0.14} nib={3} figure={"rose"} at={[500, 470]} />
                    <div className={"relative grid gap-8 md:grid-cols-[9rem_1fr_9rem]"}>
                        <aside className={"gri-margin hidden space-y-4 pt-4 text-right md:block"}>
                            <p>
                                <span className={"gri-rubric not-italic"}>{roman(home.decks.length)}</span> Zauber
                                <br />
                                im Verzeichnis
                            </p>
                            <p>
                                <span className={"gri-rubric not-italic"}>{count(home.cards)}</span> Karten
                                <br />
                                in der Schatzkammer
                            </p>
                        </aside>
                        <div className={"mx-auto max-w-2xl text-center md:text-left"}>
                            <p className={"gri-rubric gri-sc text-sm tracking-[0.35em]"}>Incipit liber {home.name}</p>
                            <p className={"gri-drop mt-4 text-left text-xl leading-relaxed sm:text-2xl"}>
                                Sei gegrüßt, {home.name}. In diesem Buch stehen deine Zauber verzeichnet, ihre Zutaten
                                und ihr Preis; was noch fehlt, ist am Rand vermerkt, und was der Markt an Zeichen
                                schickt, steht in Rot.
                            </p>
                            <div className={"mt-6 flex flex-wrap justify-center gap-x-6 gap-y-2 md:justify-start"}>
                                <Go to={"/decks"} className={"gri-link gri-sc text-lg"}>
                                    Das Verzeichnis aufschlagen
                                </Go>
                                <Go to={"/scan"} className={"gri-link gri-sc text-lg"}>
                                    Neue Karten einlesen
                                </Go>
                            </div>
                        </div>
                        <aside className={"gri-margin hidden space-y-4 pt-4 md:block"}>
                            <p>
                                Wert, geschätzt:
                                <br />
                                <span className={"gri-rubric not-italic"}>{euro(home.valueCents)}</span>
                            </p>
                            <p>
                                <span className={"gri-rubric not-italic"}>{roman(home.alarms.length)}</span> Omen
                                <br />
                                harren der Deutung
                            </p>
                        </aside>
                    </div>
                </section>

                {lead && (
                    <section className={"grid items-center gap-8 py-10 md:grid-cols-[auto_1fr]"}>
                        <Go to={lead.href} className={"relative mx-auto block pr-16 pb-10 sm:pr-20"}>
                            <Plate deck={lead} size={280} />
                            <FaceCard
                                deck={lead}
                                tone={"tinte"}
                                className={"absolute right-0 bottom-0 w-32 sm:w-36"}
                                eager={true}
                            />
                        </Go>
                        <div>
                            <p className={"gri-rubric gri-sc text-sm tracking-[0.3em]"}>Opus in fieri</p>
                            <h2 className={"gri-sc text-4xl leading-tight"}>{lead.name}</h2>
                            <p className={"gri-soft text-lg italic"}>
                                beschworen unter {lead.commander ?? lead.format}
                            </p>
                            <dl className={"mt-4 grid max-w-md grid-cols-[7rem_1fr] gap-y-1.5"}>
                                <dt className={"gri-sc gri-faint"}>Zutaten</dt>
                                <dd>
                                    <Mana symbols={lead.colors} />
                                </dd>
                                <dt className={"gri-sc gri-faint"}>Umfang</dt>
                                <dd className={"italic"}>{leaves(lead)}</dd>
                                <dt className={"gri-sc gri-faint"}>Kosten</dt>
                                <dd className={"tabular-nums"}>{euro(lead.priceCents)}</dd>
                            </dl>
                            <div className={"mt-4 max-w-md"}>
                                <Progress deck={lead} />
                            </div>
                            <Go to={lead.href} className={"gri-link gri-sc mt-4 inline-block"}>
                                Weiter daran schreiben ›
                            </Go>
                        </div>
                    </section>
                )}

                <section className={"py-10"}>
                    <SectionTitle tone={"tinte"} kicker={"Index Incantationum"} title={"Verzeichnis der Zauber"} />
                    <div className={"grid gap-x-12 lg:grid-cols-2"}>
                        {home.decks.slice(0, 12).map((deck, i) => (
                            <Spell key={deck.id} deck={deck} tone={"tinte"} index={i} />
                        ))}
                    </div>
                </section>

                <QuillRule seed={"mid"} className={"mx-auto h-2.5 w-2/3 text-[var(--ink-soft)] opacity-50"} />

                <div className={"grid gap-12 py-12 md:grid-cols-2"}>
                    <Omens home={home} tone={"tinte"} />
                    <Treasury home={home} tone={"tinte"} />
                </div>

                <div className={"py-6"}>
                    <Fresh home={home} tone={"tinte"} />
                </div>
            </main>
            <Footer tone={"tinte"} />
        </div>
    );
}

// ───────────────────────────── B3 · Bann ─────────────────────────────

/** Red wax, pressed with the sigil of a name */
function WaxSeal({ seed, size = 120 }: { seed: string; size?: number }) {
    const blob = Array.from({ length: 14 }, (_, i) => {
        const a = (i / 14) * Math.PI * 2;
        const r = 46 + ((i * 7919) % 5) - (i % 3 === 0 ? 3 : 0);
        return `${50 + Math.cos(a) * r},${50 + Math.sin(a) * r}`;
    }).join(" ");
    return (
        <svg viewBox={"0 0 100 100"} width={size} height={size} className={"gri-seal"} aria-hidden={true}>
            <defs>
                <radialGradient id={"gri-wax"} cx={"38%"} cy={"32%"} r={"75%"}>
                    <stop offset={"0%"} stopColor={"#d0463a"} />
                    <stop offset={"55%"} stopColor={"#9e1f17"} />
                    <stop offset={"100%"} stopColor={"#5e0e0a"} />
                </radialGradient>
            </defs>
            <polygon points={blob} fill={"url(#gri-wax)"} strokeLinejoin={"round"} stroke={"#7d1610"} strokeWidth={3} />
            <circle cx={50} cy={50} r={33} fill={"none"} stroke={"#5e0e0a"} strokeWidth={1.4} opacity={0.7} />
            <circle cx={50} cy={50} r={34.5} fill={"none"} stroke={"#e7826f"} strokeWidth={0.6} opacity={0.5} />
            <g transform={"translate(22 22) scale(0.56)"} color={"#5e0e0a"} opacity={0.85}>
                <Sigil seed={seed} size={100} stroke={2.2} />
            </g>
        </svg>
    );
}

export function GrimoireHomeBann({ home }: { home: ArcanaHome }) {
    const lead = home.lead;
    return (
        <div className={"gri gri-bann relative min-h-full overflow-hidden"}>
            <div className={"gri-vignette"} />
            <QuillField seed={`${home.name}-bg`} figure={"corner"} opacity={0.16} nib={3.4} letters={false} />
            {/* runes running down both margins */}
            <div className={"gri-runes-margin pointer-events-none absolute top-40 left-3 hidden xl:block"}>
                {runes(`${home.name} ${home.decks.map((deck) => deck.name).join(" ")}`).slice(0, 60)}
            </div>
            <div className={"gri-runes-margin pointer-events-none absolute top-[60rem] right-3 hidden xl:block"}>
                {runes("liber decorum incantationes").slice(0, 40)}
            </div>

            <div className={"relative z-10"}>
                <TopBar tone={"bann"} />
            </div>

            <main className={"relative z-10 mx-auto max-w-6xl px-4 sm:px-8"}>
                {/* Hero inside the summoning circle */}
                <section className={"relative grid place-items-center py-10 sm:py-16"}>
                    <SummoningCircle
                        seed={home.name}
                        className={
                            "pointer-events-none absolute top-1/2 left-1/2 w-[min(46rem,140vw)] -translate-x-1/2 -translate-y-1/2 text-[var(--ink-soft)]"
                        }
                        style={{ opacity: 0.22 }}
                    />
                    <div className={"relative max-w-xl py-16 text-center sm:py-24"}>
                        <p className={"gri-rubric gri-sc text-sm tracking-[0.4em]"}>Liber {home.name}</p>
                        <h1 className={"gri-sc mt-3 text-5xl leading-[1.05] sm:text-7xl"}>
                            <span className={"gri-rubric"}>{home.name.charAt(0)}</span>
                            {home.name.slice(1)}
                        </h1>
                        <p className={"gri-soft mt-4 text-xl italic"}>
                            {roman(home.decks.length, true)} Zauber · {count(home.cards)} Karten ·{" "}
                            {euro(home.valueCents)}
                        </p>
                        <div className={"mt-6 flex flex-wrap justify-center gap-x-6 gap-y-2"}>
                            <Go to={"/decks"} className={"gri-link gri-sc text-lg"}>
                                Das Verzeichnis
                            </Go>
                            <Go to={"/scan"} className={"gri-link gri-sc text-lg"}>
                                Karten einlesen
                            </Go>
                        </div>
                        <div className={"absolute -right-4 -bottom-2 rotate-[-12deg] sm:-right-16"}>
                            <WaxSeal seed={home.name} size={104} />
                        </div>
                    </div>
                </section>

                {lead && (
                    <section
                        className={"gri-card relative mt-6 grid items-center gap-8 p-6 sm:p-10 md:grid-cols-[auto_1fr]"}
                    >
                        <Go to={lead.href} className={"relative mx-auto block pr-16 pb-10 sm:pr-24"}>
                            <Plate deck={lead} size={300} />
                            <FaceCard
                                deck={lead}
                                tone={"bann"}
                                tilt={6}
                                className={"absolute right-0 bottom-0 w-36 sm:w-40"}
                                eager={true}
                            />
                        </Go>
                        <div className={"relative"}>
                            <p className={"gri-rubric gri-sc text-sm tracking-[0.3em]"}>Die Beschwörung in Arbeit</p>
                            <h2 className={"gri-sc text-4xl leading-tight sm:text-5xl"}>{lead.name}</h2>
                            <p className={"gri-soft text-lg italic"}>gerufen durch {lead.commander ?? lead.format}</p>
                            <ol className={"mt-5 space-y-1.5 text-lg"}>
                                <li>
                                    <span className={"gri-rubric gri-sc mr-2"}>I.</span>Man nehme{" "}
                                    <Mana symbols={lead.colors} className={"inline size-4 align-[-2px]"} />
                                </li>
                                <li>
                                    <span className={"gri-rubric gri-sc mr-2"}>II.</span>
                                    {leaves(lead)}
                                </li>
                                <li>
                                    <span className={"gri-rubric gri-sc mr-2"}>III.</span>
                                    der Preis: {euro(lead.priceCents)}
                                </li>
                            </ol>
                            <div className={"mt-5 max-w-md"}>
                                <Progress deck={lead} />
                            </div>
                            {missing(lead) > 0 && (
                                <div className={"mt-2 flex items-end gap-1 text-[var(--rubric)]"}>
                                    <QuillArrow seed={lead.name} className={"h-8 w-16 -scale-x-100 rotate-[-160deg]"} />
                                    <span className={"gri-hand text-3xl"}>noch {missing(lead)} Karten!</span>
                                </div>
                            )}
                            <Go to={lead.href} className={"gri-link gri-sc mt-4 inline-block"}>
                                Die Beschwörung fortsetzen ›
                            </Go>
                        </div>
                    </section>
                )}

                <section className={"relative py-14"}>
                    <SectionTitle tone={"bann"} kicker={"Index Incantationum"} title={"Die Zauber dieses Buches"} />
                    <span
                        className={"gri-hand gri-soft absolute top-14 right-0 hidden rotate-[-4deg] text-3xl sm:block"}
                    >
                        sortiert nach Fortschritt
                    </span>
                    <div className={"grid gap-x-10 gap-y-1 lg:grid-cols-2"}>
                        {[...home.decks]
                            .sort((a, b) => share(b) - share(a))
                            .slice(0, 12)
                            .map((deck, i) => (
                                <Spell key={deck.id} deck={deck} tone={"bann"} index={i} />
                            ))}
                    </div>
                </section>

                <div className={"grid gap-8 md:grid-cols-2"}>
                    <div className={"gri-card p-5 sm:p-7"}>
                        <Omens home={home} tone={"bann"} />
                    </div>
                    <div className={"gri-card p-5 sm:p-7"}>
                        <Treasury home={home} tone={"bann"} />
                    </div>
                </div>

                <div className={"py-14"}>
                    <Fresh home={home} tone={"bann"} />
                </div>
            </main>
            <div className={"relative z-10"}>
                <Footer tone={"bann"} />
            </div>
        </div>
    );
}
