// PROTOTYPE — throwaway. School C · Obsidian, deck overview: one column of wide
// stone tablets, each deck under its own sigil, shelves as carved dividers.
import { useState } from "react";
import type { ArcanaDeck, ArcanaDecks } from "../data";
import { count, euro, share } from "../data";
import { Go, MANA_HUE, Sigil, runes } from "../sigil";
import { ObsidianRail } from "./home";
import "./obsidian.css";

const COLORS = ["W", "U", "B", "R", "G"];

function Tablet({ deck, index }: { deck: ArcanaDeck; index: number }) {
    const done = share(deck);
    return (
        <Go
            to={deck.href}
            variant={"C"}
            className={
                "obs-tablet obs-slab arc-rise flex items-center gap-4 px-4 py-5 focus-visible:outline-none sm:gap-8 sm:px-8 sm:py-7"
            }
            style={{ ["--i" as string]: index }}
        >
            {deck.art && <div className={"obs-tablet-art"} style={{ backgroundImage: `url("${deck.art}")` }} />}
            <Sigil
                seed={deck.name}
                colors={deck.colors}
                size={88}
                className={"obs-tablet-sigil hidden shrink-0 sm:block"}
                stroke={1.1}
                ring
            />
            <Sigil
                seed={deck.name}
                colors={deck.colors}
                size={52}
                className={"obs-tablet-sigil shrink-0 sm:hidden"}
                stroke={1.4}
            />
            <div className={"min-w-0 flex-1"}>
                <div
                    className={
                        "obs-tablet-name obs-caps obs-carved truncate text-base font-bold transition-colors sm:text-2xl"
                    }
                >
                    {deck.name}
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
            </div>
            <div className={"shrink-0 text-right"}>
                <div className={"obs-carved text-lg tabular-nums sm:text-2xl"}>
                    {deck.cards}
                    {deck.target ? <span className={"text-[var(--obs-faint)]"}>/{deck.target}</span> : null}
                </div>
                <div className={"mt-1 text-xs text-[var(--obs-dim)] tabular-nums sm:text-sm"}>
                    {euro(deck.priceCents)}
                </div>
                {/* Completion as a carved groove that fills with light */}
                <div className={"mt-2 ml-auto h-[3px] w-16 bg-black shadow-[0_1px_0_rgb(255_255_255/0.07)] sm:w-24"}>
                    <div
                        className={"h-full"}
                        style={{
                            width: `${done * 100}%`,
                            background: done >= 1 ? "var(--obs-life)" : "var(--obs-dim)",
                            boxShadow: done >= 1 ? "0 0 8px var(--obs-life)" : undefined,
                        }}
                    />
                </div>
            </div>
        </Go>
    );
}

export function ObsidianDecks({ decks }: { decks: ArcanaDecks }) {
    const [query, setQuery] = useState("");
    const [colors, setColors] = useState<Array<string>>([]);
    const [format, setFormat] = useState<string | null>(null);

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
            <div className={"mx-auto max-w-5xl px-4 pt-12 md:px-10 md:pt-16"}>
                <header className={"flex flex-wrap items-end justify-between gap-6"}>
                    <div>
                        <p className={"obs-caps text-[0.55rem] text-[var(--obs-dim)]"}>Halle der Siegel</p>
                        <h1 className={"obs-caps obs-carved mt-3 text-3xl font-bold sm:text-5xl"}>Decks</h1>
                    </div>
                    <div className={"flex gap-8 text-right"}>
                        <div>
                            <div className={"obs-caps text-[0.5rem] text-[var(--obs-dim)]"}>Siegel</div>
                            <div className={"obs-carved text-2xl tabular-nums"}>{decks.decks.length}</div>
                        </div>
                        <div>
                            <div className={"obs-caps text-[0.5rem] text-[var(--obs-dim)]"}>Karten</div>
                            <div className={"obs-carved text-2xl tabular-nums"}>{count(decks.cards)}</div>
                        </div>
                        <div>
                            <div className={"obs-caps text-[0.5rem] text-[var(--obs-dim)]"}>Wert</div>
                            <div className={"obs-carved text-2xl tabular-nums"}>{euro(decks.valueCents)}</div>
                        </div>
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
                                    onClick={() => setFormat(format === name ? null : name)}
                                    className={"obs-chip obs-caps px-3 py-2 text-[0.55rem]"}
                                >
                                    {name}
                                </button>
                            ))}
                        </div>
                        <Go
                            to={"/decks"}
                            variant={"C"}
                            className={
                                "obs-caps ml-auto text-[0.6rem] text-[var(--obs-dim)] hover:text-[var(--obs-life)]"
                            }
                        >
                            + Neues Siegel
                        </Go>
                    </div>
                </div>

                {/* Shelves */}
                {shown === 0 && (
                    <p className={"mt-20 text-center text-[var(--obs-dim)] italic"}>Kein Siegel antwortet darauf.</p>
                )}
                {shelves.map((shelf) => (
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
                        <div className={"mt-5 grid gap-3"}>
                            {shelf.decks.map((deck) => (
                                <Tablet key={deck.id} deck={deck} index={index++} />
                            ))}
                        </div>
                    </section>
                ))}
            </div>
        </div>
    );
}
