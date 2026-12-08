// PROTOTYPE — throwaway. School C2 · Obsidian with the cards, home: the lead
// commander as a relic inside the self-drawing sigil, the decks as reliquaries
// with their commander set into a niche, the omens as a fan of the cards themselves.
import type { ArcanaDeck, ArcanaHome } from "../data";
import { count, euro, scry, share } from "../data";
import { Go, Mana, Sigil, runes } from "../sigil";
import { ObsidianRail } from "./home";
import "./obsidian.css";

// Completion as a rune: ᚠ begun … ᛟ whole
const stage = (deck: ArcanaDeck) => {
    const done = share(deck);
    if (done >= 1) return { rune: "ᛟ", label: "vollendet" };
    if (done >= 0.75) return { rune: "ᛞ", label: "fast" };
    if (done >= 0.4) return { rune: "ᛃ", label: "wächst" };
    return { rune: "ᚠ", label: "begonnen" };
};

/** A card in a niche; falls back to the deck's sigil where there is no card */
export function Relic(props: {
    src: string | null;
    alt: string;
    seed: string;
    colors?: Array<string>;
    lit?: boolean;
    eager?: boolean;
}) {
    return (
        <div className={"obs-niche"}>
            {props.src ? (
                <img
                    src={props.src}
                    alt={props.alt}
                    loading={props.eager ? "eager" : "lazy"}
                    className={`obs-card ${props.lit ? "obs-card-lit" : ""}`}
                />
            ) : (
                <div className={"obs-card flex items-center justify-center text-[var(--obs-dim)]"}>
                    <Sigil seed={props.seed} colors={props.colors} size={"70%"} stroke={1.2} />
                </div>
            )}
        </div>
    );
}

function Reliquary({ deck, index }: { deck: ArcanaDeck; index: number }) {
    const { rune, label } = stage(deck);
    return (
        <Go
            to={deck.href}
            className={
                "obs-reliquary obs-relic obs-slab arc-rise flex w-48 shrink-0 flex-col items-center px-4 pt-9 pb-5 sm:w-56"
            }
            style={{ ["--i" as string]: index }}
            title={deck.commander ?? deck.name}
        >
            <div className={"w-full"}>
                <Relic src={deck.card} alt={deck.commander ?? deck.name} seed={deck.name} colors={deck.colors} />
            </div>
            <span className={"obs-mono-rune obs-rune mt-4 text-xl text-[var(--obs-dim)]"} title={label}>
                {rune}
            </span>
            <span className={"obs-caps obs-carved mt-2 line-clamp-2 text-center text-[0.62rem] leading-relaxed"}>
                {deck.name}
            </span>
            <div className={"mt-3 flex items-center gap-3"}>
                <Mana symbols={deck.colors} className={"size-3.5 opacity-80"} />
                <span className={"text-xs text-[var(--obs-dim)] tabular-nums"}>
                    {deck.cards}
                    {deck.target ? ` / ${deck.target}` : ""}
                </span>
            </div>
        </Go>
    );
}

export function ObsidianHomeImages({ home }: { home: ArcanaHome }) {
    const nameRunes = runes(home.name);
    const lead = home.lead;
    return (
        <div className={"obs pb-24 md:pb-10 md:pl-16"}>
            <ObsidianRail />

            {/* The gate: the sigil draws itself around the lead commander */}
            <section
                className={
                    "relative grid min-h-[94svh] items-center gap-10 overflow-hidden px-6 py-14 lg:grid-cols-[1fr_auto_1fr] lg:gap-6 lg:px-12"
                }
            >
                <div className={"relative text-center lg:text-left"}>
                    <p className={"obs-caps arc-rise text-[0.6rem] text-[var(--obs-dim)]"}>Das Tor erkennt dich</p>
                    <h1
                        className={"obs-caps obs-carved arc-rise mt-5 text-3xl font-bold break-words sm:text-5xl"}
                        style={{ ["--i" as string]: 2, letterSpacing: "0.2em" }}
                    >
                        {home.name}
                    </h1>
                    <p
                        className={"obs-rune arc-rise mt-4 text-xl tracking-[0.4em] text-[var(--obs-life)]/70"}
                        style={{ ["--i" as string]: 4 }}
                    >
                        {nameRunes}
                    </p>
                </div>

                <div
                    className={
                        "relative mx-auto flex size-[min(88vw,560px)] items-center justify-center lg:size-[min(46vw,620px)]"
                    }
                >
                    <Sigil
                        seed={home.name}
                        size={"100%"}
                        className={"obs-gate-sigil absolute inset-0"}
                        stroke={0.35}
                        ring
                    />
                    <Sigil
                        seed={home.name}
                        size={"100%"}
                        className={"obs-gate-sigil obs-alive absolute inset-0"}
                        stroke={0.35}
                        draw
                    />
                    {lead && (
                        <Go
                            to={lead.href}
                            className={"obs-relic arc-rise relative w-[42%]"}
                            style={{ ["--i" as string]: 5 }}
                            title={lead.commander ?? lead.name}
                        >
                            <Relic
                                src={lead.card}
                                alt={lead.commander ?? lead.name}
                                seed={lead.name}
                                colors={lead.colors}
                                lit
                                eager
                            />
                        </Go>
                    )}
                </div>

                {lead && (
                    <Go
                        to={lead.href}
                        className={
                            "group arc-rise flex flex-col items-center gap-2 text-center focus-visible:outline-none lg:items-end lg:text-right"
                        }
                        style={{ ["--i" as string]: 7 }}
                    >
                        <span className={"obs-caps text-[0.55rem] text-[var(--obs-dim)]"}>Unvollendet</span>
                        <span className={"text-3xl italic group-hover:text-[var(--obs-life)]"}>{lead.name}</span>
                        <span className={"text-sm text-[var(--obs-dim)] italic"}>{lead.commander}</span>
                        {/* The carved groove that fills with light */}
                        <span className={"mt-3 block h-[3px] w-48 bg-black shadow-[0_1px_0_rgb(255_255_255/0.07)]"}>
                            <span
                                className={"block h-full bg-[var(--obs-life)] shadow-[0_0_8px_var(--obs-life)]"}
                                style={{ width: `${share(lead) * 100}%` }}
                            />
                        </span>
                        <span className={"text-sm text-[var(--obs-dim)] tabular-nums"}>
                            {lead.cards} von {lead.target ?? "–"} Karten ·{" "}
                            <span className={"obs-life"}>weiterbauen</span>
                        </span>
                    </Go>
                )}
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

            {/* The reliquaries */}
            <section className={"mt-16"}>
                <div className={"flex items-baseline justify-between px-4 md:px-10"}>
                    <h2 className={"obs-caps obs-carved text-sm"}>Die Reliquien</h2>
                    <Go
                        to={"/decks"}
                        className={"obs-caps text-[0.55rem] text-[var(--obs-dim)] hover:text-[var(--obs-life)]"}
                    >
                        Alle Decks ᛫
                    </Go>
                </div>
                <div className={"obs-monoliths mt-6 flex items-end gap-5 overflow-x-auto px-4 pt-3 pb-6 md:px-10"}>
                    {home.decks.map((deck, i) => (
                        <Reliquary key={deck.id} deck={deck} index={i} />
                    ))}
                </div>
            </section>

            {/* Omens as the cards, hoards as tablets */}
            <section className={"mt-12 grid gap-10 px-4 md:grid-cols-[1.3fr_1fr] md:px-10"}>
                <div>
                    <h2 className={"obs-caps obs-carved text-sm"}>Omen</h2>
                    <p className={"mt-1 text-sm text-[var(--obs-dim)] italic"}>Preise, die gefallen sind</p>
                    {home.alarms.length === 0 ? (
                        <p className={"mt-4 text-sm text-[var(--obs-faint)] italic"}>Die Zeichen schweigen.</p>
                    ) : (
                        <div className={"obs-fan mt-6 grid grid-cols-3 gap-3 sm:gap-5"}>
                            {home.alarms.slice(0, 6).map((alarm, i) => (
                                <Go
                                    key={alarm.id}
                                    to={alarm.href}
                                    className={"obs-relic arc-rise relative block pb-4"}
                                    style={{
                                        ["--i" as string]: i,
                                        transform: `rotate(${(i % 3) - 1}deg)`,
                                    }}
                                    title={`${alarm.name} · ${alarm.list}`}
                                >
                                    <Relic src={scry(alarm.name, "normal")} alt={alarm.name} seed={alarm.name} />
                                    <span className={"obs-qty obs-life text-xs"} data-on={true}>
                                        {alarm.priceCents === null ? "–" : euro(alarm.priceCents)}
                                    </span>
                                </Go>
                            ))}
                        </div>
                    )}
                </div>
                <div>
                    <h2 className={"obs-caps obs-carved text-sm"}>Horte</h2>
                    <p className={"mt-1 text-sm text-[var(--obs-dim)] italic"}>Was in den Truhen liegt</p>
                    <div className={"mt-4 grid gap-2"}>
                        {home.collections.map((collection, i) => (
                            <Go
                                key={collection.id}
                                to={collection.href}
                                className={"obs-slab obs-row arc-rise flex items-baseline gap-4 px-4 py-4"}
                                style={{ ["--i" as string]: i }}
                            >
                                <span className={"obs-caps min-w-0 flex-1 truncate text-[0.6rem]"}>
                                    {collection.name}
                                </span>
                                <span className={"obs-carved text-xl tabular-nums"}>{count(collection.cards)}</span>
                                <span className={"text-xs text-[var(--obs-dim)] tabular-nums"}>
                                    {euro(collection.valueCents)}
                                </span>
                            </Go>
                        ))}
                    </div>
                </div>
            </section>

            {/* What others raised, as their commanders */}
            {home.fresh.length > 0 && (
                <section className={"mt-16 px-4 md:px-10"}>
                    <div className={"obs-groove"} />
                    <h2 className={"obs-caps obs-carved mt-8 text-sm"}>Fremde Siegel</h2>
                    <div className={"mt-6 grid grid-cols-2 gap-5 sm:grid-cols-4 lg:gap-8"}>
                        {home.fresh.map((deck, i) => (
                            <Go
                                key={deck.id}
                                to={deck.href}
                                className={"obs-relic group arc-rise flex flex-col"}
                                style={{ ["--i" as string]: i }}
                            >
                                <div className={"relative"}>
                                    <Relic
                                        src={deck.card}
                                        alt={deck.commander ?? deck.name}
                                        seed={deck.name}
                                        colors={deck.colors}
                                    />
                                    <Sigil
                                        seed={deck.name}
                                        colors={deck.colors}
                                        size={44}
                                        stroke={1.6}
                                        className={
                                            "absolute -right-2 -bottom-2 rounded-full bg-[#07080a] p-1 text-[var(--obs-dim)] transition-colors group-hover:text-[var(--obs-life)]"
                                        }
                                    />
                                </div>
                                <span className={"mt-4 truncate text-sm"}>{deck.name}</span>
                                <span className={"truncate text-xs text-[var(--obs-dim)] italic"}>
                                    von {deck.owner}
                                </span>
                            </Go>
                        ))}
                    </div>
                </section>
            )}
        </div>
    );
}
