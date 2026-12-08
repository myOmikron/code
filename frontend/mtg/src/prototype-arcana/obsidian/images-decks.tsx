// PROTOTYPE — throwaway. School C2 · Obsidian with the cards, deck overview: the
// tablets keep their structure, but the commander card stands in a niche at the
// head of each; a second view makes the cards the primary object, still on the
// carved shelves.
import { useState } from "react";
import type { ArcanaDeck, ArcanaDecks } from "../data";
import { count, euro, share } from "../data";
import { Go, MANA_HUE, Sigil, runes } from "../sigil";
import { ObsidianRail } from "./home";
import { Relic } from "./images-home";
import "./obsidian.css";

const COLORS = ["W", "U", "B", "R", "G"];

function Groove({ deck }: { deck: ArcanaDeck }) {
    const done = share(deck);
    return (
        <div className={"h-[3px] w-full bg-black shadow-[0_1px_0_rgb(255_255_255/0.07)]"}>
            <div
                className={"h-full"}
                style={{
                    width: `${done * 100}%`,
                    background: done >= 1 ? "var(--obs-life)" : "var(--obs-dim)",
                    boxShadow: done >= 1 ? "0 0 8px var(--obs-life)" : undefined,
                }}
            />
        </div>
    );
}

function Tablet({ deck, index }: { deck: ArcanaDeck; index: number }) {
    return (
        <Go
            to={deck.href}
            className={
                "obs-tablet obs-relic obs-slab arc-rise flex items-center gap-4 p-3 pr-4 focus-visible:outline-none sm:gap-8 sm:p-4 sm:pr-8"
            }
            style={{ ["--i" as string]: index }}
        >
            {deck.art && <div className={"obs-tablet-art"} style={{ backgroundImage: `url("${deck.art}")` }} />}
            <div className={"w-20 shrink-0 sm:w-32"}>
                <Relic src={deck.card} alt={deck.commander ?? deck.name} seed={deck.name} colors={deck.colors} />
            </div>
            <div className={"min-w-0 flex-1"}>
                <div className={"flex items-center gap-3"}>
                    <Sigil
                        seed={deck.name}
                        colors={deck.colors}
                        size={30}
                        stroke={2}
                        className={"obs-tablet-sigil hidden shrink-0 sm:block"}
                    />
                    <div
                        className={
                            "obs-tablet-name obs-caps obs-carved truncate text-sm font-bold transition-colors sm:text-2xl"
                        }
                    >
                        {deck.name}
                    </div>
                </div>
                <div className={"mt-1 truncate text-sm text-[var(--obs-dim)] italic sm:text-base"}>
                    {deck.commander ?? "ohne Kommandeur"} · {deck.format}
                </div>
                <div
                    className={
                        "obs-tablet-runes obs-rune mt-2 hidden truncate text-sm text-[var(--obs-life)]/70 sm:block"
                    }
                >
                    {runes(deck.name)}
                </div>
                {/* On a phone the numbers go under the name; the card takes the room */}
                <div className={"mt-3 flex items-baseline gap-3 sm:hidden"}>
                    <span className={"obs-carved tabular-nums"}>
                        {deck.cards}
                        {deck.target ? <span className={"text-[var(--obs-faint)]"}>/{deck.target}</span> : null}
                    </span>
                    <span className={"text-xs text-[var(--obs-dim)] tabular-nums"}>{euro(deck.priceCents)}</span>
                </div>
                <div className={"mt-2 w-24 sm:hidden"}>
                    <Groove deck={deck} />
                </div>
            </div>
            <div className={"hidden shrink-0 text-right sm:block"}>
                <div className={"obs-carved text-2xl tabular-nums"}>
                    {deck.cards}
                    {deck.target ? <span className={"text-[var(--obs-faint)]"}>/{deck.target}</span> : null}
                </div>
                <div className={"mt-1 text-sm text-[var(--obs-dim)] tabular-nums"}>{euro(deck.priceCents)}</div>
                <div className={"mt-2 ml-auto w-24"}>
                    <Groove deck={deck} />
                </div>
            </div>
        </Go>
    );
}

/** The cards as the primary object: one card per deck, the name carved beneath */
function Relics({ decks, start }: { decks: Array<ArcanaDeck>; start: number }) {
    return (
        <div className={"grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4"}>
            {decks.map((deck, i) => (
                <Go
                    key={deck.id}
                    to={deck.href}
                    className={"obs-relic group arc-rise flex flex-col"}
                    style={{ ["--i" as string]: start + i }}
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
                            size={40}
                            stroke={1.8}
                            className={
                                "absolute -top-2 -right-2 rounded-full bg-[#07080a] p-1 text-[var(--obs-dim)] transition-colors group-hover:text-[var(--obs-life)]"
                            }
                        />
                    </div>
                    <span
                        className={
                            "obs-caps obs-carved mt-3 truncate text-[0.62rem] transition-colors group-hover:text-white"
                        }
                    >
                        {deck.name}
                    </span>
                    <span className={"mt-1 flex items-baseline justify-between gap-2 text-xs text-[var(--obs-dim)]"}>
                        <span className={"truncate italic"}>{deck.format}</span>
                        <span className={"shrink-0 tabular-nums"}>
                            {deck.cards}
                            {deck.target ? `/${deck.target}` : ""}
                        </span>
                    </span>
                    <div className={"mt-2"}>
                        <Groove deck={deck} />
                    </div>
                </Go>
            ))}
        </div>
    );
}

export function ObsidianDecksImages({ decks }: { decks: ArcanaDecks }) {
    const [query, setQuery] = useState("");
    const [colors, setColors] = useState<Array<string>>([]);
    const [format, setFormat] = useState<string | null>(null);
    const [view, setView] = useState<"tablets" | "relics">("tablets");

    const matches = (deck: ArcanaDeck) =>
        (query.trim() === "" ||
            `${deck.name} ${deck.commander ?? ""}`.toLowerCase().includes(query.trim().toLowerCase())) &&
        colors.every((color) => deck.colors.includes(color)) &&
        (format === null || deck.format === format);
    const shelves = decks.shelves
        .map((shelf) => ({ ...shelf, decks: shelf.decks.filter(matches) }))
        .filter((shelf) => shelf.decks.length > 0);
    const shown = shelves.reduce((sum, shelf) => sum + shelf.decks.length, 0);

    let index = 0;
    return (
        <div className={"obs min-h-svh pb-24 md:pb-16 md:pl-16"}>
            <ObsidianRail />
            <div className={"mx-auto max-w-6xl px-4 pt-12 md:px-10 md:pt-16"}>
                <header className={"flex flex-wrap items-end justify-between gap-6"}>
                    <div>
                        <p className={"obs-caps text-[0.55rem] text-[var(--obs-dim)]"}>Halle der Reliquien</p>
                        <h1 className={"obs-caps obs-carved mt-3 text-3xl font-bold sm:text-5xl"}>Decks</h1>
                    </div>
                    <div className={"flex gap-6 text-right sm:gap-8"}>
                        {[
                            { label: "Siegel", value: count(decks.decks.length) },
                            { label: "Karten", value: count(decks.cards) },
                            { label: "Wert", value: euro(decks.valueCents) },
                        ].map((stat) => (
                            <div key={stat.label}>
                                <div className={"obs-caps text-[0.5rem] text-[var(--obs-dim)]"}>{stat.label}</div>
                                <div className={"obs-carved text-xl tabular-nums sm:text-2xl"}>{stat.value}</div>
                            </div>
                        ))}
                    </div>
                </header>

                {/* Filters */}
                <div className={"mt-10 flex flex-col gap-5"}>
                    <input
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                        placeholder={"Nenne einen Namen…"}
                        className={"obs-slot w-full px-5 py-4 text-lg"}
                    />
                    <div className={"flex flex-wrap items-center gap-x-8 gap-y-4"}>
                        <div className={"flex items-center gap-3"}>
                            {COLORS.map((color) => {
                                const on = colors.includes(color);
                                return (
                                    <button
                                        key={color}
                                        type={"button"}
                                        aria-pressed={on}
                                        title={color}
                                        data-on={colors.length === 0 ? undefined : on}
                                        onClick={() =>
                                            setColors((now) => (on ? now.filter((c) => c !== color) : [...now, color]))
                                        }
                                        className={"obs-mana-dot size-8"}
                                        style={{ background: MANA_HUE[color] }}
                                    />
                                );
                            })}
                        </div>
                        <div className={"flex flex-wrap gap-2"}>
                            {decks.formats.map((name) => (
                                <button
                                    key={name}
                                    type={"button"}
                                    data-on={format === name}
                                    onClick={() => setFormat((now) => (now === name ? null : name))}
                                    className={"obs-chip obs-caps px-3 py-2 text-[0.55rem]"}
                                >
                                    {name}
                                </button>
                            ))}
                        </div>
                        <div className={"ml-auto flex gap-2"}>
                            {(
                                [
                                    ["tablets", "Tafeln"],
                                    ["relics", "Reliquien"],
                                ] as const
                            ).map(([key, label]) => (
                                <button
                                    key={key}
                                    type={"button"}
                                    data-on={view === key}
                                    onClick={() => setView(key)}
                                    className={"obs-chip obs-caps px-3 py-2 text-[0.55rem]"}
                                >
                                    {label}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Shelves */}
                {shown === 0 && (
                    <p className={"mt-20 text-center text-[var(--obs-dim)] italic"}>Kein Siegel antwortet darauf.</p>
                )}
                {shelves.map((shelf) => {
                    const start = index;
                    index += shelf.decks.length;
                    return (
                        <section key={shelf.name} className={"mt-14"}>
                            <div className={"flex items-center gap-4"}>
                                <span className={"obs-rune text-[var(--obs-faint)]"}>ᛜ</span>
                                <h2 className={"obs-caps obs-carved shrink-0 text-xs"}>{shelf.name}</h2>
                                <div className={"obs-groove flex-1"} />
                                <span
                                    className={
                                        "obs-rune hidden shrink-0 text-sm tracking-[0.3em] text-[var(--obs-faint)] sm:inline"
                                    }
                                >
                                    {runes(shelf.name)}
                                </span>
                                <span className={"shrink-0 text-xs text-[var(--obs-dim)] tabular-nums"}>
                                    {shelf.decks.length}
                                </span>
                            </div>
                            <div className={"mt-6"}>
                                {view === "tablets" ? (
                                    <div className={"grid gap-3"}>
                                        {shelf.decks.map((deck, i) => (
                                            <Tablet key={deck.id} deck={deck} index={start + i} />
                                        ))}
                                    </div>
                                ) : (
                                    <Relics decks={shelf.decks} start={start} />
                                )}
                            </div>
                        </section>
                    );
                })}
            </div>
        </div>
    );
}
