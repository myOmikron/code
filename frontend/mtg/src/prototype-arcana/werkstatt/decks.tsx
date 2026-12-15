// PROTOTYPE — throwaway. Werkstatt deck overview: the "Alle Decks" editor tab.
import { useState } from "react";
import type { ArcanaDeck, ArcanaDecks } from "../data";
import { count, euro, share } from "../data";
import { Mana, Sigil } from "../sigil";
import { DeckInspector, Notes, OracleLog } from "./parts";
import { Shell, useGo } from "./shell";
import { useLayout } from "./state";

export function WerkstattDecks({ decks }: { decks: ArcanaDecks }) {
    const layout = useLayout();
    const go = useGo();
    const [selected, setSelected] = useState<ArcanaDeck | null>(decks.decks[0] ?? null);
    const [view, setView] = useState<"table" | "grid">("table");
    const [filter, setFilter] = useState("");

    const shown = decks.decks.filter((deck) =>
        `${deck.name} ${deck.commander ?? ""} ${deck.format}`.toLowerCase().includes(filter.toLowerCase()),
    );

    const editor = (
        <div className={"flex min-h-full flex-col"}>
            <div
                className={
                    "sticky top-0 z-[1] flex flex-wrap items-center gap-2 border-b border-[var(--ws-line)] bg-[var(--ws-editor)] px-4 py-2"
                }
            >
                <input
                    value={filter}
                    onChange={(event) => setFilter(event.target.value)}
                    placeholder={"Filtern: Name, Kommandeur, Format"}
                    className={"ws-input w-full sm:w-72"}
                />
                <span className={"flex-1"} />
                <button
                    className={"ws-btn"}
                    data-on={view === "table" ? "true" : undefined}
                    onClick={() => setView("table")}
                >
                    ☰ Tabelle
                </button>
                <button
                    className={"ws-btn"}
                    data-on={view === "grid" ? "true" : undefined}
                    onClick={() => setView("grid")}
                >
                    ▦ Karten
                </button>
            </div>

            {view === "table" ? (
                <div className={"overflow-x-auto"}>
                    <table className={"w-full min-w-[640px] border-collapse"}>
                        <thead>
                            <tr className={"ws-label text-left"}>
                                <th className={"w-8 py-2 pl-4"} />
                                <th className={"py-2 font-normal"}>Name</th>
                                <th className={"py-2 font-normal"}>Kommandeur</th>
                                <th className={"py-2 font-normal"}>Format</th>
                                <th className={"py-2 font-normal"}>Farben</th>
                                <th className={"py-2 font-normal"}>Karten</th>
                                <th className={"py-2 pr-4 text-right font-normal"}>Wert</th>
                            </tr>
                        </thead>
                        <tbody>
                            {shown.map((deck) => (
                                <tr
                                    key={deck.id}
                                    className={"ws-row cursor-pointer border-t border-[var(--ws-line)]"}
                                    style={{ display: "table-row" }}
                                    data-on={selected?.id === deck.id ? "true" : undefined}
                                    onClick={() => setSelected(deck)}
                                    onDoubleClick={() => go(deck.href)}
                                >
                                    <td className={"py-1.5 pl-4"}>
                                        <Sigil
                                            seed={deck.name}
                                            colors={deck.colors}
                                            size={18}
                                            stroke={3}
                                            className={"text-[var(--ws-gold)]"}
                                        />
                                    </td>
                                    <td className={"py-1.5"}>{deck.name}</td>
                                    <td className={"ws-italic py-1.5 text-[var(--ws-dim)]"}>{deck.commander ?? "–"}</td>
                                    <td className={"py-1.5 text-[var(--ws-dim)]"}>{deck.format}</td>
                                    <td className={"py-1.5"}>
                                        <Mana symbols={deck.colors} className={"size-3.5"} />
                                    </td>
                                    <td className={"py-1.5"}>
                                        <span className={"flex items-center gap-2"}>
                                            <span className={"h-1 w-16 bg-[var(--ws-line)]"}>
                                                <span
                                                    className={"block h-full bg-[var(--ws-gold)]"}
                                                    style={{ width: `${share(deck) * 100}%` }}
                                                />
                                            </span>
                                            <span className={"tabular-nums"}>
                                                {deck.cards}
                                                {deck.target ? `/${deck.target}` : ""}
                                            </span>
                                        </span>
                                    </td>
                                    <td className={"py-1.5 pr-4 text-right tabular-nums"}>{euro(deck.priceCents)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            ) : (
                <div className={"grid grid-cols-2 gap-4 p-4 sm:grid-cols-3 lg:grid-cols-5"}>
                    {shown.map((deck) => (
                        <button
                            key={deck.id}
                            className={"group text-left"}
                            onClick={() => setSelected(deck)}
                            onDoubleClick={() => go(deck.href)}
                        >
                            {deck.card ? (
                                <img
                                    src={deck.card}
                                    alt={deck.commander ?? deck.name}
                                    loading={"lazy"}
                                    className={`ws-card w-full transition ${selected?.id === deck.id ? "shadow-[0_0_0_2px_var(--ws-lilac)]" : "opacity-80 group-hover:opacity-100"}`}
                                />
                            ) : (
                                <div
                                    className={"ws-card ws-frame grid w-full place-items-center text-[var(--ws-gold)]"}
                                >
                                    <Sigil seed={deck.name} colors={deck.colors} size={"60%"} />
                                </div>
                            )}
                            <div className={"mt-1.5 flex items-center gap-1.5"}>
                                <Sigil
                                    seed={deck.name}
                                    size={13}
                                    stroke={3}
                                    className={"shrink-0 text-[var(--ws-gold)]"}
                                />
                                <span className={"truncate"}>{deck.name}</span>
                            </div>
                        </button>
                    ))}
                </div>
            )}
            <p className={"mt-auto px-4 py-3 text-[var(--ws-faint)]"}>
                Doppelklick öffnet ein Deck in einem neuen Tab.
            </p>
        </div>
    );

    return (
        <Shell
            layout={layout}
            current={{ href: "/decks", label: "Alle Decks", kind: "decks", seed: "decks" }}
            decks={decks.decks}
            activeDeck={selected?.id}
            onPickDeck={(deck) => (selected?.id === deck.id ? go(deck.href) : setSelected(deck))}
            searchView={
                <div className={"px-3"}>
                    <input
                        value={filter}
                        onChange={(event) => setFilter(event.target.value)}
                        placeholder={"Decks filtern"}
                        className={"ws-input w-full"}
                    />
                    <p className={"mt-2 text-[var(--ws-faint)]"}>{shown.length} Treffer</p>
                </div>
            }
            crumbs={["Werkstatt", "Decks", selected?.folder ?? "Alle"]}
            editor={editor}
            inspector={<DeckInspector deck={selected} />}
            panels={[
                {
                    id: "regale",
                    label: "Regale",
                    content: (
                        <Notes
                            items={decks.shelves.map((shelf) => ({
                                level: "info" as const,
                                text: `${shelf.name}: ${shelf.decks.length} Decks · ${count(shelf.decks.reduce((sum, deck) => sum + deck.cards, 0))} Karten · ${euro(shelf.decks.reduce((sum, deck) => sum + deck.priceCents, 0))}`,
                            }))}
                        />
                    ),
                },
                { id: "orakel", label: "Orakel", content: <OracleLog /> },
            ]}
            status={
                <>
                    <span>ᛞ {decks.decks.length} Decks</span>
                    <span>{count(decks.cards)} Karten</span>
                    <span>{euro(decks.valueCents)}</span>
                    {selected && <span className={"hidden sm:inline-flex"}>▸ {selected.name}</span>}
                </>
            }
        />
    );
}
