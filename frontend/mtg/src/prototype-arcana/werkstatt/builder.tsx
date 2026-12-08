// PROTOTYPE — throwaway. Werkstatt builder: a deck opened as an editor tab, the
// editor split into the deck list and the card search.
import { useState } from "react";
import type { ArcanaBuild, ArcanaCard } from "../data";
import { SAMPLE_DECKS, TYPE_LABEL, euro } from "../data";
import { Mana } from "../sigil";
import { useWorkbench } from "../workbench";
import { CurvePanel, DeckInspector, Notes, OracleLog } from "./parts";
import { Section, Shell, Splitter } from "./shell";
import { oracle, useLayout, useWide } from "./state";

export function WerkstattBuilder({ build }: { build: ArcanaBuild }) {
    const layout = useLayout();
    const [state, patch] = layout;
    const wide = useWide();
    const bench = useWorkbench(build);
    const [mode, setMode] = useState<"rows" | "cards">("cards");
    const deck = build.deck;

    const add = (card: ArcanaCard) => {
        bench.add(card);
        oracle(`+1 ${card.name}`, "add");
    };
    const remove = (card: ArcanaCard) => {
        bench.remove(card.id);
        oracle(`−1 ${card.name}`, "remove");
    };

    const list = (
        <div className={"pb-10"}>
            <div className={"flex items-baseline gap-3 px-4 pt-4 pb-2"}>
                <h1 className={"ws-heading truncate text-xl"}>{deck.name}</h1>
                <span className={"text-[var(--ws-faint)] tabular-nums"}>
                    {bench.total}
                    {deck.target ? ` / ${deck.target}` : ""}
                </span>
            </div>
            {build.description && <p className={"ws-italic px-4 pb-3 text-[var(--ws-dim)]"}>{build.description}</p>}
            {bench.groups.map((group) => (
                <section key={group.type} id={`ws-group-${group.type}`} className={"mt-2"}>
                    <h2 className={"ws-label flex items-center gap-2 px-4 py-1"}>
                        {TYPE_LABEL[group.type]}
                        <span className={"text-[var(--ws-gold)]"}>{group.count}</span>
                        <span className={"h-px flex-1 bg-[var(--ws-line)]"} />
                    </h2>
                    {group.cards.map((card) => (
                        <div
                            key={card.id}
                            className={"ws-row group"}
                            onPointerEnter={() => bench.setHovered(card)}
                            data-on={bench.hovered?.id === card.id ? "true" : undefined}
                        >
                            <span className={"w-5 text-right text-[var(--ws-gold)] tabular-nums"}>{card.quantity}</span>
                            <span className={"min-w-0 flex-1 truncate"}>{card.name}</span>
                            <Mana symbols={card.cost.length > 0 ? card.cost : []} className={"size-3.5"} />
                            {group.type !== "Commander" && (
                                <span
                                    className={"flex opacity-0 transition group-hover:opacity-100 max-md:opacity-100"}
                                >
                                    <button
                                        className={"ws-qty"}
                                        onClick={() => remove(card)}
                                        aria-label={`${card.name} entfernen`}
                                    >
                                        −
                                    </button>
                                    <button
                                        className={"ws-qty"}
                                        onClick={() => add(card)}
                                        aria-label={`${card.name} hinzufügen`}
                                    >
                                        +
                                    </button>
                                </span>
                            )}
                        </div>
                    ))}
                </section>
            ))}
        </div>
    );

    const search = (
        <div className={"flex h-full min-h-0 flex-col"}>
            <div className={"flex flex-none items-center gap-2 border-b border-[var(--ws-line)] px-3 py-2"}>
                <input
                    value={bench.query}
                    onChange={(event) => bench.setQuery(event.target.value)}
                    placeholder={"Karte suchen (Scryfall-Syntax)"}
                    className={"ws-input min-w-0 flex-1"}
                    spellCheck={false}
                />
                <button
                    className={"ws-btn"}
                    data-on={mode === "cards" ? "true" : undefined}
                    onClick={() => setMode("cards")}
                    title={"Bilder"}
                >
                    ▦
                </button>
                <button
                    className={"ws-btn"}
                    data-on={mode === "rows" ? "true" : undefined}
                    onClick={() => setMode("rows")}
                    title={"Zeilen"}
                >
                    ☰
                </button>
            </div>
            <div className={"min-h-0 flex-1 overflow-y-auto"}>
                {bench.searching && <p className={"px-3 py-2 text-[var(--ws-faint)]"}>[orakel] befragt Scryfall …</p>}
                {mode === "cards" ? (
                    <div className={"grid grid-cols-[repeat(auto-fill,minmax(118px,1fr))] gap-3 p-3"}>
                        {bench.results.map((card) => (
                            <button
                                key={card.id}
                                className={"group relative text-left"}
                                onPointerEnter={() => bench.setHovered(card)}
                                onClick={() => add(card)}
                                title={`${card.name} hinzufügen`}
                            >
                                {card.image ? (
                                    <img
                                        src={card.image}
                                        alt={card.name}
                                        loading={"lazy"}
                                        className={"ws-card w-full opacity-85 transition group-hover:opacity-100"}
                                    />
                                ) : (
                                    <div className={"ws-card ws-frame w-full p-2"}>{card.name}</div>
                                )}
                                <span
                                    className={
                                        "absolute top-1 right-1 grid size-6 place-items-center bg-[var(--ws-gold)] text-[#1a1326] opacity-0 transition group-hover:opacity-100"
                                    }
                                >
                                    +
                                </span>
                            </button>
                        ))}
                    </div>
                ) : (
                    bench.results.map((card) => (
                        <button
                            key={card.id}
                            className={"ws-row w-full text-left"}
                            onPointerEnter={() => bench.setHovered(card)}
                            onClick={() => add(card)}
                        >
                            <span className={"text-[var(--ws-gold)]"}>+</span>
                            <span className={"min-w-0 flex-1 truncate"}>{card.name}</span>
                            <span className={"hidden truncate text-[var(--ws-faint)] lg:inline"}>{card.typeLine}</span>
                            <Mana symbols={card.cost} className={"size-3.5"} />
                        </button>
                    ))
                )}
            </div>
        </div>
    );

    const split = wide && state.split;
    const editor = split ? (
        <div className={"flex h-full min-h-0"}>
            <div className={"min-h-0 overflow-y-auto"} style={{ width: state.splitW }}>
                <div className={"ws-label border-b border-[var(--ws-line)] px-4 py-1.5"}>Gruppe 1 · Deckliste</div>
                {list}
            </div>
            <Splitter axis={"x"} value={state.splitW} set={(splitW) => patch({ splitW })} min={300} max={1100} />
            <div className={"flex min-w-0 flex-1 flex-col"}>
                <div className={"ws-label flex-none border-b border-[var(--ws-line)] px-4 py-1.5"}>
                    Gruppe 2 · Kartensuche
                </div>
                <div className={"min-h-0 flex-1"}>{search}</div>
            </div>
        </div>
    ) : (
        list
    );

    const inspected = bench.hovered ?? bench.cards.find((card) => card.zone === "Commander") ?? null;
    const lands = bench.groups.find((group) => group.type === "Land")?.count ?? 0;
    const outside = bench.cards.filter((card) => card.colors.some((color) => !deck.colors.includes(color)));

    return (
        <Shell
            layout={layout}
            splittable
            current={{ href: deck.href, label: deck.name, kind: "deck", seed: deck.name }}
            decks={build.sample ? SAMPLE_DECKS : [deck]}
            activeDeck={deck.id}
            outline={
                <Section title={"Gliederung"}>
                    {bench.groups.map((group) => (
                        <button
                            key={group.type}
                            className={"ws-tree-row"}
                            onClick={() =>
                                document
                                    .getElementById(`ws-group-${group.type}`)
                                    ?.scrollIntoView({ behavior: "smooth" })
                            }
                        >
                            <span className={"text-[var(--ws-gold)]"}>◇</span>
                            <span className={"truncate"}>{TYPE_LABEL[group.type]}</span>
                            <span className={"ml-auto text-[var(--ws-faint)]"}>{group.count}</span>
                        </button>
                    ))}
                </Section>
            }
            searchView={
                split ? (
                    <p className={"px-4 py-2 text-[var(--ws-faint)]"}>Die Suche liegt in Gruppe 2 des Editors.</p>
                ) : (
                    search
                )
            }
            crumbs={["Werkstatt", "Decks", deck.name, "Deckliste"]}
            editor={editor}
            inspector={
                inspected ? (
                    <div className={"space-y-3 px-4 pb-6"}>
                        {inspected.image && (
                            <img src={inspected.image} alt={inspected.name} className={"ws-card w-full"} />
                        )}
                        <div className={"ws-heading"}>{inspected.name}</div>
                        <div className={"ws-italic text-[var(--ws-dim)]"}>{inspected.typeLine}</div>
                        <div className={"flex items-center justify-between"}>
                            <Mana symbols={inspected.cost} className={"size-4"} />
                            <span className={"text-[var(--ws-gold)] tabular-nums"}>{euro(inspected.priceCents)}</span>
                        </div>
                    </div>
                ) : (
                    <DeckInspector deck={deck} />
                )
            }
            panels={[
                { id: "kurve", label: "Kurve", content: <CurvePanel curve={bench.curve} devotion={bench.devotion} /> },
                {
                    id: "hinweise",
                    label: "Hinweise",
                    content: (
                        <Notes
                            items={[
                                deck.target && bench.total !== deck.target
                                    ? { level: "warn" as const, text: `${bench.total} von ${deck.target} Karten` }
                                    : { level: "ok" as const, text: "Die Zahl der Karten stimmt" },
                                lands < 33
                                    ? { level: "warn" as const, text: `Nur ${lands} Länder — 35 bis 38 sind üblich` }
                                    : { level: "ok" as const, text: `${lands} Länder` },
                                ...outside.map((card) => ({
                                    level: "warn" as const,
                                    text: `${card.name} liegt außerhalb der Farbidentität`,
                                })),
                            ]}
                        />
                    ),
                },
                { id: "orakel", label: "Orakel", content: <OracleLog /> },
            ]}
            status={
                <>
                    <span>{deck.format}</span>
                    <span className={"tabular-nums"}>
                        ᛞ {bench.total}
                        {deck.target ? `/${deck.target}` : ""}
                    </span>
                    <span className={"tabular-nums"}>{euro(bench.valueCents)}</span>
                    <span className={"hidden sm:inline-flex"}>
                        <Mana symbols={deck.colors} className={"size-3"} />
                    </span>
                </>
            }
            paletteExtra={(query) => {
                if (!query.startsWith("+")) return [];
                const name = query.slice(1).trim();
                if (name !== bench.query) queueMicrotask(() => bench.setQuery(name));
                return bench.results.slice(0, 8).map((card) => ({
                    id: `add-${card.id}`,
                    label: `+ ${card.name}`,
                    hint: card.typeLine.split("—")[0].trim(),
                    run: () => add(card),
                }));
            }}
        />
    );
}
