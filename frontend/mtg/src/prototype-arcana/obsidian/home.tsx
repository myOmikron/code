// PROTOTYPE — throwaway. School C · Obsidian, home: a gate of black glass with the
// member's sigil drawing itself, then the decks as a row of standing stones.
import { useLocation } from "@tanstack/react-router";
import type { ArcanaDeck, ArcanaHome } from "../data";
import { count, euro, share } from "../data";
import { Go, Mana, SECTIONS, Sigil, runes } from "../sigil";
import "./obsidian.css";

/** The rune rail on the left edge, a bottom bar on a phone */
export function ObsidianRail() {
    const path = useLocation().pathname;
    return (
        <nav
            className={
                "obs-rail fixed inset-x-0 bottom-0 z-30 flex justify-around border-t border-black bg-[#07080a]/95 py-1 md:inset-x-auto md:top-0 md:bottom-0 md:left-0 md:w-16 md:flex-col md:items-center md:justify-center md:gap-2 md:border-t-0 md:border-r md:bg-transparent md:py-0"
            }
        >
            {SECTIONS.map((section) => (
                <Go
                    key={section.to}
                    to={section.to}
                    variant={"C"}
                    on={section.to === "/home" ? path === "/home" : path.startsWith(section.to)}
                    title={section.label}
                >
                    <span className={"obs-rune"}>{section.rune}</span>
                    <span className={"obs-tip obs-caps hidden md:block"}>{section.label}</span>
                </Go>
            ))}
        </nav>
    );
}

// Completion as a rune: ᚠ begun … ᛟ whole
const stage = (deck: ArcanaDeck) => {
    const done = share(deck);
    if (done >= 1) return { rune: "ᛟ", label: "vollendet" };
    if (done >= 0.75) return { rune: "ᛞ", label: "fast" };
    if (done >= 0.4) return { rune: "ᛃ", label: "wächst" };
    return { rune: "ᚠ", label: "begonnen" };
};

function Monolith({ deck, index }: { deck: ArcanaDeck; index: number }) {
    const { rune, label } = stage(deck);
    const height = 360 + ((deck.name.length * 37) % 5) * 14;
    return (
        <Go
            to={deck.href}
            variant={"C"}
            className={
                "obs-monolith obs-slab arc-rise relative flex w-40 shrink-0 flex-col items-center px-4 pt-10 pb-5"
            }
            style={{ height, ["--i" as string]: index }}
            title={deck.commander ?? deck.name}
        >
            <div className={"obs-slit relative h-[46%] w-14 overflow-hidden bg-black"}>
                {deck.art && (
                    <img
                        src={deck.art}
                        alt={""}
                        className={"absolute inset-0 size-full object-cover"}
                        style={{ objectPosition: "center 30%" }}
                    />
                )}
            </div>
            <span className={"obs-mono-rune obs-rune mt-4 text-2xl text-[var(--obs-dim)]"} title={label}>
                {rune}
            </span>
            <div className={"flex flex-1 items-end"}>
                <span
                    className={"obs-caps obs-carved obs-vertical max-h-40 overflow-hidden text-[0.7rem] leading-tight"}
                >
                    {deck.name}
                </span>
            </div>
            <div className={"mt-3 flex flex-col items-center gap-1"}>
                <Mana symbols={deck.colors} className={"size-3.5 opacity-80"} />
                <span className={"text-xs text-[var(--obs-dim)] tabular-nums"}>
                    {deck.cards}
                    {deck.target ? ` / ${deck.target}` : ""}
                </span>
            </div>
        </Go>
    );
}

export function ObsidianHome({ home }: { home: ArcanaHome }) {
    const nameRunes = runes(home.name);
    return (
        <div className={"obs pb-24 md:pb-10 md:pl-16"}>
            <ObsidianRail />

            {/* The gate */}
            <section
                className={"relative flex min-h-[92svh] flex-col items-center justify-center overflow-hidden px-6"}
            >
                <svg
                    viewBox={"0 0 100 100"}
                    className={"pointer-events-none absolute size-[150vmin] text-white/[0.035]"}
                    fill={"none"}
                    stroke={"currentColor"}
                    strokeWidth={0.12}
                    aria-hidden={true}
                >
                    <g className={"arc-turn"} style={{ ["--arc-turn" as string]: "600s" }}>
                        <polygon points={"50,2 91.6,74 8.4,74"} />
                        <polygon points={"50,98 8.4,26 91.6,26"} />
                        {Array.from({ length: 72 }, (_, i) => (
                            <line
                                key={i}
                                x1={50}
                                y1={1}
                                x2={50}
                                y2={i % 6 === 0 ? 4 : 2}
                                transform={`rotate(${i * 5} 50 50)`}
                            />
                        ))}
                    </g>
                    <circle cx={50} cy={50} r={49} />
                    <circle cx={50} cy={50} r={33} />
                </svg>
                <Sigil
                    seed={home.name}
                    size={"min(78vmin, 640px)"}
                    className={"obs-gate-sigil absolute"}
                    stroke={0.35}
                    ring
                />
                <Sigil
                    seed={home.name}
                    size={"min(78vmin, 640px)"}
                    className={"obs-gate-sigil obs-alive absolute"}
                    stroke={0.35}
                    draw
                />

                <div
                    className={
                        "obs-rune absolute top-1/2 right-4 hidden -translate-y-1/2 flex-col items-center gap-3 text-lg text-[var(--obs-faint)] sm:flex md:right-10"
                    }
                    aria-hidden={true}
                >
                    {[...nameRunes].map((rune, i) => (
                        <span key={i} className={"arc-rise"} style={{ ["--i" as string]: i + 8 }}>
                            {rune}
                        </span>
                    ))}
                </div>

                <div className={"relative text-center"}>
                    <p className={"obs-caps arc-rise text-[0.6rem] text-[var(--obs-dim)]"}>Das Tor erkennt dich</p>
                    <h1
                        className={"obs-caps obs-carved arc-rise mt-5 text-3xl font-bold break-words sm:text-6xl"}
                        style={{ ["--i" as string]: 2, letterSpacing: "0.22em" }}
                    >
                        {home.name}
                    </h1>
                    <p
                        className={"obs-rune arc-rise mt-4 text-xl tracking-[0.4em] text-[var(--obs-life)]/70"}
                        style={{ ["--i" as string]: 4 }}
                    >
                        {nameRunes}
                    </p>
                    {home.lead && (
                        <Go
                            to={home.lead.href}
                            variant={"C"}
                            className={
                                "group arc-rise mt-12 inline-flex flex-col items-center gap-2 focus-visible:outline-none"
                            }
                            style={{ ["--i" as string]: 6 }}
                        >
                            <span className={"obs-caps text-[0.55rem] text-[var(--obs-dim)]"}>Unvollendet</span>
                            <span className={"text-2xl italic group-hover:text-[var(--obs-life)]"}>
                                {home.lead.name}
                            </span>
                            <span className={"text-sm text-[var(--obs-dim)] tabular-nums"}>
                                {home.lead.cards} von {home.lead.target ?? "–"} Karten ·{" "}
                                <span className={"obs-life"}>weiterbauen</span>
                            </span>
                        </Go>
                    )}
                </div>
                <span className={"obs-caps absolute bottom-6 text-[0.5rem] text-[var(--obs-faint)]"}>
                    ᛫ hinab zu den Steinen ᛫
                </span>
            </section>

            {/* Engraved stats band */}
            <section className={"obs-slab mx-4 grid grid-cols-2 gap-px md:mx-10 md:grid-cols-4"}>
                {[
                    { label: "Decks", value: count(home.decks.length) },
                    { label: "Karten", value: count(home.cards) },
                    { label: "Wert", value: euro(home.valueCents) },
                    { label: "Omen", value: count(home.alarms.length) },
                ].map((stat) => (
                    <div key={stat.label} className={"px-5 py-5 text-center"}>
                        <div className={"obs-caps text-[0.55rem] text-[var(--obs-dim)]"}>{stat.label}</div>
                        <div className={"obs-carved mt-2 text-2xl tabular-nums sm:text-3xl"}>{stat.value}</div>
                    </div>
                ))}
            </section>

            {/* The monoliths */}
            <section className={"mt-16"}>
                <div className={"flex items-baseline justify-between px-4 md:px-10"}>
                    <h2 className={"obs-caps obs-carved text-sm"}>Die stehenden Steine</h2>
                    <Go
                        to={"/decks"}
                        variant={"C"}
                        className={"obs-caps text-[0.55rem] text-[var(--obs-dim)] hover:text-[var(--obs-life)]"}
                    >
                        Alle Decks ᛫
                    </Go>
                </div>
                <div className={"obs-monoliths mt-6 flex items-end gap-5 overflow-x-auto px-4 pb-6 md:px-10"}>
                    {home.decks.map((deck, i) => (
                        <Monolith key={deck.id} deck={deck} index={i} />
                    ))}
                    <Go
                        to={"/decks"}
                        variant={"C"}
                        className={
                            "obs-monolith flex h-[360px] w-40 shrink-0 flex-col items-center justify-center gap-3 border border-dashed border-[#26282b] text-[var(--obs-dim)] hover:text-[var(--obs-life)]"
                        }
                    >
                        <span className={"text-3xl"}>+</span>
                        <span className={"obs-caps text-[0.55rem]"}>Neuer Stein</span>
                    </Go>
                </div>
            </section>

            {/* Tablets: omens & hoards */}
            <section className={"mt-12 grid gap-6 px-4 md:grid-cols-2 md:px-10"}>
                <div>
                    <h2 className={"obs-caps obs-carved text-sm"}>Omen</h2>
                    <p className={"mt-1 text-sm text-[var(--obs-dim)] italic"}>Preise, die gefallen sind</p>
                    <div className={"mt-4 grid gap-2"}>
                        {home.alarms.length === 0 && (
                            <p className={"text-sm text-[var(--obs-faint)] italic"}>Die Zeichen schweigen.</p>
                        )}
                        {home.alarms.map((alarm, i) => (
                            <Go
                                key={alarm.id}
                                to={alarm.href}
                                variant={"C"}
                                className={"obs-slab obs-row arc-rise flex items-center gap-4 px-4 py-3"}
                                style={{ ["--i" as string]: i }}
                            >
                                <Sigil
                                    seed={alarm.name}
                                    size={28}
                                    className={"shrink-0 text-[var(--obs-life)]"}
                                    stroke={2}
                                />
                                <span className={"min-w-0 flex-1"}>
                                    <span className={"block truncate"}>{alarm.name}</span>
                                    <span className={"block truncate text-xs text-[var(--obs-dim)] italic"}>
                                        {alarm.list}
                                    </span>
                                </span>
                                <span className={"obs-life tabular-nums"}>
                                    {alarm.priceCents === null ? "–" : euro(alarm.priceCents)}
                                </span>
                            </Go>
                        ))}
                    </div>
                </div>
                <div>
                    <h2 className={"obs-caps obs-carved text-sm"}>Horte</h2>
                    <p className={"mt-1 text-sm text-[var(--obs-dim)] italic"}>Was in den Truhen liegt</p>
                    <div className={"mt-4 grid gap-2 sm:grid-cols-2"}>
                        {home.collections.map((collection, i) => (
                            <Go
                                key={collection.id}
                                to={collection.href}
                                variant={"C"}
                                className={"obs-slab obs-row arc-rise block px-4 py-4"}
                                style={{ ["--i" as string]: i }}
                            >
                                <span className={"obs-caps block truncate text-[0.6rem]"}>{collection.name}</span>
                                <span className={"obs-carved mt-3 block text-xl tabular-nums"}>
                                    {count(collection.cards)}
                                </span>
                                <span className={"text-xs text-[var(--obs-dim)] tabular-nums"}>
                                    {euro(collection.valueCents)}
                                </span>
                            </Go>
                        ))}
                    </div>
                </div>
            </section>

            {/* What others raised */}
            {home.fresh.length > 0 && (
                <section className={"mt-16 px-4 md:px-10"}>
                    <div className={"obs-groove"} />
                    <h2 className={"obs-caps obs-carved mt-8 text-sm"}>Fremde Siegel</h2>
                    <div className={"mt-6 grid grid-cols-2 gap-6 sm:grid-cols-4"}>
                        {home.fresh.map((deck) => (
                            <Go
                                key={deck.id}
                                to={deck.href}
                                variant={"C"}
                                className={"group flex flex-col items-center text-center"}
                            >
                                <Sigil
                                    seed={deck.name}
                                    colors={deck.colors}
                                    size={96}
                                    className={
                                        "text-[var(--obs-dim)] transition-colors group-hover:text-[var(--obs-life)]"
                                    }
                                />
                                <span className={"mt-3 text-sm"}>{deck.name}</span>
                                <span className={"text-xs text-[var(--obs-dim)] italic"}>von {deck.owner}</span>
                            </Go>
                        ))}
                    </div>
                </section>
            )}
        </div>
    );
}
