// PROTOTYPE — throwaway. School B, Grimoire: the deck list as a register.
// No tiles: every deck is one typeset entry line, the shelves are chapters, the
// formats are marginal notes, and the commander's plate appears in the margin
// while an entry is looked at.
import { useState } from "react";
import { count, euro } from "../data";
import type { ArcanaDeck, ArcanaDecks } from "../data";
import { Go, Mana, Sigil } from "../sigil";
import { Progress, RunningHead, ThumbIndex, V, leaves, roman } from "./home";
import { QuillField } from "./quill";
import "./grimoire.css";

const matches = (deck: ArcanaDeck, query: string) => {
    const needle = query.trim().toLowerCase();
    if (needle === "") return true;
    return [deck.name, deck.commander ?? "", deck.format].some((text) => text.toLowerCase().includes(needle));
};

export function GrimoireDecks({ decks }: { decks: ArcanaDecks }) {
    const [query, setQuery] = useState("");
    const [looked, setLooked] = useState<ArcanaDeck | null>(decks.decks[0] ?? null);
    const shelves = decks.shelves
        .map((shelf) => ({ ...shelf, decks: shelf.decks.filter((deck) => matches(deck, query)) }))
        .filter((shelf) => shelf.decks.length > 0);
    const anchor = (index: number) => `gri-caput-${index}`;

    return (
        <div className={"gri pb-24"}>
            <RunningHead title={"Register der Decks"} folio={"fol. iii"} />
            <ThumbIndex />

            <main
                className={
                    "gri-book gri-leaf relative mx-auto max-w-6xl overflow-hidden px-5 pt-10 pb-20 sm:px-10 lg:w-[calc(100%-6rem)]"
                }
            >
                <QuillField seed={"register"} figure={"rose"} opacity={0.11} nib={3} at={[620, 320]} />
                <div className={"relative grid gap-8 lg:grid-cols-[11rem_1fr_13rem]"}>
                    {/* Chapter index */}
                    <nav className={"hidden lg:block"}>
                        <div className={"sticky top-6"}>
                            <p className={"gri-sc gri-rubric mb-3 text-sm tracking-[0.3em]"}>Capita</p>
                            <ol className={"space-y-1.5"}>
                                {shelves.map((shelf, i) => (
                                    <li key={shelf.name}>
                                        <a href={`#${anchor(i)}`} className={"flex gap-2 hover:text-[var(--rubric)]"}>
                                            <span className={"gri-rubric gri-sc w-8 text-right"}>
                                                {roman(i + 1, true)}
                                            </span>
                                            <span className={"min-w-0 truncate"}>{shelf.name}</span>
                                        </a>
                                    </li>
                                ))}
                            </ol>
                            <p className={"gri-faint mt-8 text-sm leading-relaxed italic"}>
                                Summa: {count(decks.decks.length)} Decks, {count(decks.cards)} Karten, geschätzt auf{" "}
                                {euro(decks.valueCents)}.
                            </p>
                        </div>
                    </nav>

                    {/* The register itself */}
                    <div className={"min-w-0"}>
                        <h1 className={"gri-sc text-center text-4xl tracking-[0.18em] sm:text-5xl"}>
                            <span className={"gri-rubric"}>R</span>egister
                        </h1>
                        <p className={"gri-soft mt-1 mb-8 text-center italic"}>
                            aller Decks, nach Regalen geordnet{decks.sample && " — Beispieleinträge"}
                        </p>

                        <label className={"mb-10 block"}>
                            <span className={"gri-sc gri-faint text-sm tracking-widest"}>Quaere</span>
                            <input
                                className={"gri-ink"}
                                value={query}
                                onChange={(event) => setQuery(event.target.value)}
                                placeholder={"Name, Kommandeur oder Format …"}
                            />
                        </label>

                        {shelves.length === 0 && (
                            <p className={"gri-soft text-center italic"}>Kein Eintrag passt auf „{query}“.</p>
                        )}

                        {shelves.map((shelf, i) => (
                            <section key={shelf.name} id={anchor(i)} className={"mb-12 scroll-mt-6"}>
                                <h2
                                    className={
                                        "mb-4 flex items-baseline gap-3 border-b border-[rgb(29_26_22/0.25)] pb-1"
                                    }
                                >
                                    <span className={"gri-sc gri-rubric text-2xl"}>Caput {roman(i + 1, true)}</span>
                                    <span className={"gri-sc text-xl"}>{shelf.name}</span>
                                    <span className={"gri-faint ml-auto text-sm italic"}>
                                        {roman(shelf.decks.length)} Einträge
                                    </span>
                                </h2>
                                <ol>
                                    {shelf.decks.map((deck, j) => (
                                        <li
                                            key={deck.id}
                                            className={"arc-rise"}
                                            style={{ ["--i" as string]: j }}
                                            onMouseEnter={() => setLooked(deck)}
                                            onFocus={() => setLooked(deck)}
                                        >
                                            <Go
                                                to={deck.href}
                                                variant={V}
                                                className={
                                                    "gri-entry grid grid-cols-[2.25rem_1fr] gap-x-3 rounded-sm px-1 py-2 sm:grid-cols-[2.25rem_1fr_6.5rem]"
                                                }
                                            >
                                                <span className={"row-span-2 self-start pt-0.5 text-[var(--ink-soft)]"}>
                                                    <Sigil
                                                        seed={deck.name}
                                                        colors={deck.colors}
                                                        size={36}
                                                        stroke={1.6}
                                                    />
                                                </span>
                                                <span className={"flex min-w-0 items-baseline gap-2"}>
                                                    <span className={"gri-entry-name gri-sc min-w-0 truncate text-lg"}>
                                                        {deck.name}
                                                    </span>
                                                    <span className={"gri-leader"} />
                                                    <span className={"shrink-0 tabular-nums"}>
                                                        {deck.cards}
                                                        {deck.target ? (
                                                            <span className={"gri-faint"}>/{deck.target}</span>
                                                        ) : null}
                                                    </span>
                                                    <span className={"w-20 shrink-0 text-right"}>
                                                        {euro(deck.priceCents)}
                                                    </span>
                                                </span>
                                                <span
                                                    className={
                                                        "gri-faint row-span-2 hidden self-start pt-1 text-right text-sm italic sm:block"
                                                    }
                                                >
                                                    {deck.format}
                                                    <span className={"mt-1 flex justify-end"}>
                                                        <Mana symbols={deck.colors} className={"size-3.5"} />
                                                    </span>
                                                </span>
                                                <span className={"gri-soft min-w-0 truncate text-[0.98rem] italic"}>
                                                    {deck.commander ?? "ohne Kommandeur"}
                                                    <span className={"sm:hidden"}> · {deck.format}</span>
                                                </span>
                                            </Go>
                                        </li>
                                    ))}
                                </ol>
                            </section>
                        ))}
                    </div>

                    {/* The margin: whatever entry is looked at, as an engraved plate */}
                    <aside className={"hidden lg:block"}>
                        {looked && (
                            <figure className={"gri-plate sticky top-6"} key={looked.id}>
                                <div
                                    className={
                                        "arc-rise aspect-[4/5] overflow-hidden border border-[var(--ink)] p-1.5 shadow-[0_0_0_4px_var(--vellum),0_0_0_5px_rgb(29_26_22/0.4)]"
                                    }
                                >
                                    {looked.art ? (
                                        <img
                                            src={looked.art}
                                            alt={""}
                                            className={"gri-engrave h-full w-full object-cover object-[center_25%]"}
                                        />
                                    ) : (
                                        <div className={"grid h-full place-items-center text-[var(--ink-soft)]"}>
                                            <Sigil seed={looked.name} size={110} ring />
                                        </div>
                                    )}
                                </div>
                                <figcaption className={"mt-3 text-center"}>
                                    <span className={"gri-sc block text-lg leading-tight"}>{looked.name}</span>
                                    <span className={"gri-soft block text-sm italic"}>{leaves(looked)}</span>
                                    <span className={"mt-2 block"}>
                                        <Progress deck={looked} />
                                    </span>
                                </figcaption>
                            </figure>
                        )}
                    </aside>
                </div>
                <p className={"gri-faint absolute right-6 bottom-5 italic sm:right-10"}>fol. iii r</p>
            </main>
        </div>
    );
}
