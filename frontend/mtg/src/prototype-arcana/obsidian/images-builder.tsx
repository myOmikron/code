// PROTOTYPE — throwaway. School C2 · Obsidian with the cards, builder: the ritual
// circle stays as the map of the deck, the chosen sector's cards lie on the altar
// as the cards themselves, the incantation answers with cards too. The card the
// pointer rests on rises out of the circle.
import { useState } from "react";
import type { ArcanaBuild, ArcanaCard, CardType } from "../data";
import { TYPE_LABEL, count, euro } from "../data";
import { Go, MANA_HUE } from "../sigil";
import { useWorkbench } from "../workbench";
import type { Workbench } from "../workbench";
import { Circle, Staves } from "./builder";
import { ObsidianRail } from "./home";
import { Relic } from "./images-home";
import "./obsidian.css";

/** A card in the deck: copies on a stone chip, −/+ where the pointer rests */
function AltarCard({ card, bench }: { card: ArcanaCard; bench: Workbench }) {
    return (
        <div
            className={"obs-relic relative pb-3"}
            tabIndex={0}
            onMouseEnter={() => bench.setHovered(card)}
            onMouseLeave={() => bench.setHovered(null)}
            onFocus={() => bench.setHovered(card)}
            onBlur={() => bench.setHovered(null)}
            title={card.name}
        >
            <Relic src={card.image} alt={card.name} seed={card.name} colors={card.colors} />
            <div className={"obs-hands"}>
                <button
                    type={"button"}
                    className={"obs-btn"}
                    onClick={() => bench.remove(card.id)}
                    aria-label={`${card.name} weniger`}
                >
                    −
                </button>
                <button
                    type={"button"}
                    className={"obs-btn"}
                    onClick={() => bench.add(card)}
                    aria-label={`${card.name} mehr`}
                >
                    +
                </button>
            </div>
            <span className={"obs-qty obs-carved text-sm"} data-on={card.quantity > 1}>
                ×{card.quantity}
            </span>
        </div>
    );
}

/** A card the incantation found: a click lays it on the altar */
function Answer({ card, bench, inDeck }: { card: ArcanaCard; bench: Workbench; inDeck: number }) {
    return (
        <button
            type={"button"}
            className={"obs-relic relative block w-full pb-3 text-left"}
            onClick={() => bench.add(card)}
            onMouseEnter={() => bench.setHovered(card)}
            onMouseLeave={() => bench.setHovered(null)}
            aria-label={`${card.name} hinzufügen`}
            title={card.name}
        >
            <Relic src={card.image} alt={card.name} seed={card.name} colors={card.colors} />
            {inDeck > 0 && (
                <span className={"obs-qty text-xs"} data-on={true}>
                    ×{inDeck}
                </span>
            )}
        </button>
    );
}

export function ObsidianBuilderImages({ build }: { build: ArcanaBuild }) {
    const bench = useWorkbench(build);
    const [selected, setSelected] = useState<CardType | null>(null);
    const listed = selected === null ? bench.groups : bench.groups.filter((group) => group.type === selected);
    const target = build.deck.target;
    const complete = target !== null && bench.total >= target;
    const copies = (name: string) =>
        bench.cards.filter((card) => card.name === name).reduce((sum, card) => sum + card.quantity, 0);

    return (
        <div className={"obs min-h-svh pb-24 md:pb-0 md:pl-16"}>
            <ObsidianRail />
            <div className={"grid lg:h-svh lg:grid-cols-[26rem_1fr_19rem]"}>
                {/* Left: the circle, the curve, the colours */}
                <aside className={"flex min-h-0 flex-col overflow-y-auto border-black px-4 pt-8 pb-8 lg:border-r"}>
                    <div className={"flex items-start justify-between gap-4"}>
                        <div className={"min-w-0"}>
                            <Go
                                to={"/decks"}
                                className={"obs-caps text-[0.55rem] text-[var(--obs-dim)] hover:text-[var(--obs-life)]"}
                            >
                                ᛫ Halle der Reliquien
                            </Go>
                            <h1 className={"obs-caps obs-carved mt-2 truncate text-xl font-bold"}>{build.deck.name}</h1>
                            <p className={"truncate text-sm text-[var(--obs-dim)] italic"}>
                                {build.deck.commander ?? build.deck.format}
                            </p>
                        </div>
                        <div className={"shrink-0 text-right"}>
                            <div className={`text-4xl tabular-nums ${complete ? "obs-life" : "obs-carved"}`}>
                                {bench.total}
                                {target !== null && (
                                    <span className={"text-xl text-[var(--obs-faint)]"}>/{target}</span>
                                )}
                            </div>
                            <div className={"text-xs text-[var(--obs-dim)] tabular-nums"}>{euro(bench.valueCents)}</div>
                        </div>
                    </div>

                    {/* The circle; the hovered card rises out of it */}
                    <div className={"relative mt-4 flex justify-center"}>
                        <div
                            className={"w-full transition-opacity duration-300"}
                            style={{ opacity: bench.hovered ? 0.18 : 1 }}
                        >
                            <Circle bench={bench} build={build} selected={selected} select={setSelected} />
                        </div>
                        {bench.hovered?.image && (
                            <img
                                key={bench.hovered.id}
                                src={bench.hovered.image}
                                alt={bench.hovered.name}
                                className={
                                    "obs-preview absolute top-1/2 left-1/2 w-[62%] -translate-x-1/2 -translate-y-1/2 rounded-[4.5%/3.2%]"
                                }
                            />
                        )}
                    </div>

                    <div className={"obs-groove mt-4"} />
                    <div className={"mt-6 flex justify-center"}>
                        <Staves curve={bench.curve} />
                    </div>
                    <div className={"mt-6 flex items-end justify-center gap-4"}>
                        {(["W", "U", "B", "R", "G"] as const).map((color) => {
                            const amount = bench.devotion[color];
                            return (
                                <div
                                    key={color}
                                    className={"flex flex-col items-center gap-1"}
                                    title={`${amount} ${color}`}
                                >
                                    <span
                                        className={"obs-mana-dot block"}
                                        style={{
                                            background: MANA_HUE[color],
                                            width: 10 + Math.min(18, amount),
                                            height: 10 + Math.min(18, amount),
                                            opacity: amount === 0 ? 0.15 : 1,
                                        }}
                                    />
                                    <span className={"text-xs text-[var(--obs-dim)] tabular-nums"}>{amount}</span>
                                </div>
                            );
                        })}
                    </div>
                    {build.description && (
                        <p className={"mt-8 text-center text-sm text-[var(--obs-dim)] italic"}>„{build.description}“</p>
                    )}
                </aside>

                {/* Centre: the altar, the chosen sector's cards */}
                <main className={"obs-scroll min-h-0 overflow-y-auto px-4 pt-8 pb-12 sm:px-8"}>
                    <div className={"flex flex-wrap items-baseline justify-between gap-3"}>
                        <h2 className={"obs-caps obs-carved text-sm"}>
                            {selected === null ? "Der Altar" : TYPE_LABEL[selected]}
                        </h2>
                        <div className={"flex flex-wrap gap-2"}>
                            {bench.groups.map((group) => (
                                <button
                                    key={group.type}
                                    type={"button"}
                                    data-on={selected === group.type}
                                    onClick={() => setSelected((now) => (now === group.type ? null : group.type))}
                                    className={"obs-chip obs-caps px-2.5 py-1.5 text-[0.5rem]"}
                                >
                                    {TYPE_LABEL[group.type]} {group.count}
                                </button>
                            ))}
                        </div>
                    </div>
                    {listed.map((group) => (
                        <section key={group.type} className={"mt-8"}>
                            {selected === null && (
                                <div className={"mb-5 flex items-center gap-3"}>
                                    <span className={"obs-caps text-[0.55rem] text-[var(--obs-dim)]"}>
                                        {TYPE_LABEL[group.type]}
                                    </span>
                                    <div className={"obs-groove flex-1"} />
                                    <span className={"text-xs text-[var(--obs-dim)] tabular-nums"}>
                                        {count(group.count)}
                                    </span>
                                </div>
                            )}
                            <div
                                className={
                                    "grid grid-cols-3 gap-x-3 gap-y-6 sm:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6"
                                }
                            >
                                {group.cards.map((card) => (
                                    <AltarCard key={card.id} card={card} bench={bench} />
                                ))}
                            </div>
                        </section>
                    ))}
                </main>

                {/* Right: the incantation */}
                <aside className={"flex min-h-0 flex-col border-black lg:border-l"}>
                    <div className={"p-4 pt-8"}>
                        <p className={"obs-caps text-[0.55rem] text-[var(--obs-dim)]"}>Beschwörung</p>
                        <input
                            value={bench.query}
                            onChange={(event) => bench.setQuery(event.target.value)}
                            placeholder={"Rufe eine Karte…"}
                            className={"obs-slot mt-3 w-full px-4 py-3"}
                        />
                        <p className={"mt-2 h-4 text-xs text-[var(--obs-faint)] italic"}>
                            {bench.searching
                                ? "Die Stimmen antworten…"
                                : bench.query.trim().length < 2
                                  ? "Vorschläge, bis du rufst · ein Klick legt sie auf den Altar"
                                  : `${bench.results.length} antworten`}
                        </p>
                    </div>
                    <div
                        className={
                            "obs-scroll grid min-h-0 flex-1 grid-cols-3 content-start gap-x-3 gap-y-5 overflow-y-auto px-4 pb-8 max-lg:max-h-[80svh] sm:grid-cols-4 lg:grid-cols-2"
                        }
                    >
                        {bench.results.map((card) => (
                            <Answer key={card.id} card={card} bench={bench} inDeck={copies(card.name)} />
                        ))}
                    </div>
                </aside>
            </div>
        </div>
    );
}
