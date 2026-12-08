// PROTOTYPE — throwaway. Werkstatt home: the "Willkommen" editor tab.
import { useState } from "react";
import type { ArcanaDeck, ArcanaHome } from "../data";
import { count, euro, share } from "../data";
import { Go, Mana, Sigil, runes } from "../sigil";
import { DeckInspector, Notes, OracleLog } from "./parts";
import { Section, Shell, useGo } from "./shell";
import { useLayout } from "./state";

/** The collections and alarms, for the Schatzkammer view */
function Treasury({ home }: { home: ArcanaHome }) {
    return (
        <>
            <Section title={"Sammlungen"}>
                {home.collections.map((collection) => (
                    <Go key={collection.id} to={collection.href} className={"ws-row"}>
                        <span className={"text-[var(--ws-gold)]"}>ᚲ</span>
                        <span className={"truncate"}>{collection.name}</span>
                        <span className={"ml-auto text-[var(--ws-faint)] tabular-nums"}>{count(collection.cards)}</span>
                    </Go>
                ))}
            </Section>
            <Section title={"Omen"}>
                {home.alarms.map((alarm) => (
                    <Go key={alarm.id} to={alarm.href} className={"ws-row"}>
                        <span className={"text-[var(--ws-lilac)]"}>ᛁ</span>
                        <span className={"truncate"}>{alarm.name}</span>
                        <span className={"ml-auto text-[var(--ws-gold)] tabular-nums"}>
                            {alarm.priceCents !== null ? euro(alarm.priceCents) : "–"}
                        </span>
                    </Go>
                ))}
            </Section>
        </>
    );
}

export function WerkstattHome({ home }: { home: ArcanaHome }) {
    const layout = useLayout();
    const go = useGo();
    const [focus, setFocus] = useState<ArcanaDeck | null>(home.lead);
    const [filter, setFilter] = useState("");

    const recent = [...home.decks].sort((a, b) => share(a) - share(b)).slice(0, 6);

    const editor = (
        <div className={"mx-auto max-w-6xl px-5 py-8 md:px-10 md:py-12"}>
            {/* masthead */}
            <div className={"relative flex flex-wrap items-center gap-6"}>
                <Sigil
                    seed={home.name}
                    size={112}
                    ring
                    draw
                    stroke={0.8}
                    className={"shrink-0 text-[var(--ws-gold)] opacity-90"}
                />
                <div className={"min-w-0"}>
                    <div className={"ws-label"}>Werkstatt von</div>
                    <h1 className={"ws-serif text-4xl text-[var(--ws-text)] md:text-5xl"}>{home.name}</h1>
                    <div className={"mt-1 text-[var(--ws-faint)]"}>{runes(home.name)}</div>
                </div>
            </div>

            <div className={"mt-10 grid grid-cols-[minmax(0,1fr)] gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]"}>
                <div className={"space-y-8"}>
                    <div>
                        <h2 className={"ws-heading mb-2"}>Beginnen</h2>
                        <ul className={"space-y-1"}>
                            {[
                                { to: "/decks", rune: "ᛞ", label: "Neues Deck anlegen …" },
                                { to: "/scan", rune: "ᛊ", label: "Karten einlesen …" },
                                { to: "/collections", rune: "ᚲ", label: "Sammlung öffnen …" },
                                { to: "/global/decks", rune: "ᛖ", label: "Fremde Werke durchsehen …" },
                            ].map((action) => (
                                <li key={action.to}>
                                    <Go to={action.to} className={"ws-link flex items-center gap-2 no-underline"}>
                                        <span className={"w-4 text-center"}>{action.rune}</span>
                                        {action.label}
                                    </Go>
                                </li>
                            ))}
                        </ul>
                    </div>
                    <div>
                        <h2 className={"ws-heading mb-2"}>Zuletzt bearbeitet</h2>
                        <ul>
                            {recent.map((deck) => (
                                <li key={deck.id}>
                                    <button
                                        className={"ws-row -mx-3 w-full text-left"}
                                        onPointerEnter={() => setFocus(deck)}
                                        onClick={() => go(deck.href)}
                                    >
                                        <Sigil
                                            seed={deck.name}
                                            colors={deck.colors}
                                            size={16}
                                            stroke={3}
                                            className={"shrink-0 text-[var(--ws-gold)]"}
                                        />
                                        <span className={"truncate"}>{deck.name}</span>
                                        <span className={"ml-auto shrink-0 text-[var(--ws-faint)] tabular-nums"}>
                                            {deck.cards}
                                            {deck.target ? `/${deck.target}` : ""}
                                        </span>
                                    </button>
                                </li>
                            ))}
                        </ul>
                    </div>
                    <div>
                        <h2 className={"ws-heading mb-2"}>Omen</h2>
                        {home.alarms.map((alarm) => (
                            <Go key={alarm.id} to={alarm.href} className={"ws-row -mx-3"}>
                                <span className={"text-[var(--ws-lilac)]"}>ᛁ</span>
                                <span className={"truncate"}>{alarm.name}</span>
                                <span className={"ml-auto text-[var(--ws-gold)] tabular-nums"}>
                                    {alarm.priceCents !== null ? euro(alarm.priceCents) : "–"}
                                </span>
                            </Go>
                        ))}
                    </div>
                </div>

                <div>
                    <h2 className={"ws-heading mb-3"}>Kommandeure</h2>
                    <div className={"grid grid-cols-3 gap-3 sm:grid-cols-4"}>
                        {home.decks.slice(0, 8).map((deck) => (
                            <button
                                key={deck.id}
                                className={"group text-left"}
                                onPointerEnter={() => setFocus(deck)}
                                onFocus={() => setFocus(deck)}
                                onClick={() => go(deck.href)}
                            >
                                {deck.card ? (
                                    <img
                                        src={deck.card}
                                        alt={deck.commander ?? deck.name}
                                        loading={"lazy"}
                                        className={
                                            "ws-card w-full opacity-80 transition group-hover:opacity-100 group-hover:shadow-[0_0_0_1px_var(--ws-gold)]"
                                        }
                                    />
                                ) : (
                                    <div
                                        className={
                                            "ws-card ws-frame grid w-full place-items-center text-[var(--ws-gold)]"
                                        }
                                    >
                                        <Sigil seed={deck.name} colors={deck.colors} size={"60%"} />
                                    </div>
                                )}
                                <div className={"mt-1 truncate text-[11.5px]"}>{deck.name}</div>
                            </button>
                        ))}
                    </div>

                    {home.fresh.length > 0 && (
                        <>
                            <h2 className={"ws-heading mt-8 mb-3"}>Fremde Werke</h2>
                            <div className={"grid grid-cols-[minmax(0,1fr)] gap-2 sm:grid-cols-2"}>
                                {home.fresh.map((deck) => (
                                    <Go
                                        key={deck.id}
                                        to={deck.href}
                                        className={
                                            "ws-frame flex items-center gap-3 p-2 hover:border-[var(--ws-gold-dim)]"
                                        }
                                    >
                                        {deck.art ? (
                                            <img
                                                src={deck.art}
                                                alt={""}
                                                loading={"lazy"}
                                                className={"size-12 shrink-0 object-cover"}
                                            />
                                        ) : (
                                            <Sigil seed={deck.name} size={48} />
                                        )}
                                        <span className={"min-w-0"}>
                                            <span className={"block truncate"}>{deck.name}</span>
                                            <span className={"block truncate text-[var(--ws-faint)]"}>
                                                von {deck.owner ?? "?"} · {euro(deck.priceCents)}
                                            </span>
                                        </span>
                                        <span className={"ml-auto"}>
                                            <Mana symbols={deck.colors} className={"size-3"} />
                                        </span>
                                    </Go>
                                ))}
                            </div>
                        </>
                    )}
                </div>
            </div>
        </div>
    );

    const searchView = (
        <div className={"px-3"}>
            <input
                value={filter}
                onChange={(event) => setFilter(event.target.value)}
                placeholder={"Decks durchsuchen"}
                className={"ws-input mb-2 w-full"}
            />
            {home.decks
                .filter((deck) => `${deck.name} ${deck.commander ?? ""}`.toLowerCase().includes(filter.toLowerCase()))
                .map((deck) => (
                    <button
                        key={deck.id}
                        className={"ws-row -mx-3 w-[calc(100%+1.5rem)] text-left"}
                        onClick={() => go(deck.href)}
                    >
                        <Sigil seed={deck.name} size={14} stroke={3} className={"shrink-0 text-[var(--ws-gold)]"} />
                        <span className={"truncate"}>{deck.name}</span>
                    </button>
                ))}
        </div>
    );

    return (
        <Shell
            layout={layout}
            current={{ href: "/home", label: "Willkommen", kind: "home", seed: "home" }}
            decks={home.decks}
            activeDeck={focus?.id}
            searchView={searchView}
            treasury={<Treasury home={home} />}
            crumbs={["Werkstatt", "Willkommen"]}
            editor={editor}
            inspector={<DeckInspector deck={focus} />}
            panels={[
                { id: "orakel", label: "Orakel", content: <OracleLog /> },
                {
                    id: "hinweise",
                    label: "Hinweise",
                    content: (
                        <Notes
                            items={[
                                ...home.decks
                                    .filter((deck) => share(deck) < 1)
                                    .map((deck) => ({
                                        level: "warn" as const,
                                        text: `${deck.name}: noch ${(deck.target ?? deck.cards) - deck.cards} Karten`,
                                    })),
                                ...home.alarms.map((alarm) => ({
                                    level: "info" as const,
                                    text: `${alarm.name} hat die Schwelle auf „${alarm.list}“ erreicht`,
                                })),
                            ]}
                        />
                    ),
                },
            ]}
            status={
                <>
                    <span>ᛞ {home.decks.length} Decks</span>
                    <span>ᚲ {count(home.cards)} Karten</span>
                    <span>{euro(home.valueCents)}</span>
                    <span>ᛁ {home.alarms.length} Omen</span>
                </>
            }
        />
    );
}
