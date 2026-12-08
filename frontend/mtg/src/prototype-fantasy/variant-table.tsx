// PROTOTYPE — throwaway. Variant A, "Kartentisch": the home page is a card game in
// progress on a tavern table. The deck being built is the leader card on the left,
// decks / collection / community are three lanes of cards each with its row score,
// the piles sit on the right, and the navigation is the hand of cards at the bottom.
import type { ReactNode } from "react";
import type { Realm, RealmDeck } from "./realm";
import { count, euro, share } from "./realm";
import { Go, Pips, SECTIONS } from "./shared";

export function VariantTable({ realm }: { realm: Realm }) {
    const { lead } = realm;
    const middle = (SECTIONS.length - 1) / 2;

    return (
        <div className={"pfa pf-table fixed inset-0 z-40 overflow-x-hidden overflow-y-auto"}>
            <div className={"pf-candle"} />
            <div className={"relative mx-auto flex min-h-full max-w-[104rem] flex-col gap-4 p-3 pb-20 sm:p-5 sm:pb-20"}>
                <div
                    className={
                        "grid flex-1 gap-4 lg:grid-cols-[17rem_minmax(0,1fr)] xl:grid-cols-[17rem_minmax(0,1fr)_11rem]"
                    }
                >
                    {/* ── the leader: who plays, and the deck on the anvil ── */}
                    <aside className={"pfa-panel pf-rise flex flex-col gap-4 p-5"}>
                        <Go to={"/profile"} className={"flex items-center gap-3"}>
                            <span className={"pfa-token"}>{realm.name.slice(0, 1).toUpperCase()}</span>
                            <span className={"min-w-0 leading-tight"}>
                                <span className={"pfa-caps block truncate text-xl text-(--gold-hi)"}>{realm.name}</span>
                                <span className={"block text-sm italic opacity-70"}>Planarium</span>
                            </span>
                        </Go>

                        {lead !== null && (
                            <>
                                <p className={"pfa-caps -mb-2 text-center text-sm text-(--gold)"}>
                                    ── {share(lead) < 1 ? "Im Bau" : "Jüngstes Deck"} ──
                                </p>
                                <Card deck={lead} className={"mx-auto w-full max-w-[14rem]"} big />
                                {lead.target !== null && (
                                    <div>
                                        <div className={"h-2 rounded-full bg-black/60 ring-1 ring-(--gold)/40"}>
                                            <div
                                                className={
                                                    "h-full rounded-full bg-linear-to-r from-[#8a6a2c] to-(--gold-hi)"
                                                }
                                                style={{ width: `${share(lead) * 100}%` }}
                                            />
                                        </div>
                                        <p className={"mt-1 flex justify-between text-sm"}>
                                            <span>
                                                {lead.cards} / {lead.target} Karten
                                            </span>
                                            <span className={"text-(--gold-hi)"}>{euro(lead.priceCents)}</span>
                                        </p>
                                    </div>
                                )}
                                <Go to={lead.href} className={"pfa-btn"}>
                                    Weiterbauen
                                </Go>
                            </>
                        )}
                    </aside>

                    {/* ── the board: three lanes ── */}
                    <main className={"flex min-w-0 flex-col gap-3"}>
                        <Lane
                            order={1}
                            glyph={"⚔"}
                            label={"Meine Decks"}
                            score={count(realm.decks.length)}
                            to={"/decks"}
                        >
                            {realm.rest.map((deck) => (
                                <Card key={deck.id} deck={deck} className={"w-[7.6rem] shrink-0"} />
                            ))}
                            <Go to={"/decks"} className={"pfa-slot pfa-caps w-[7.6rem] shrink-0 text-sm"}>
                                <span>
                                    <span className={"block text-3xl"}>+</span>Neues Deck
                                </span>
                            </Go>
                        </Lane>

                        <Lane order={2} glyph={"❖"} label={"Sammlung"} score={count(realm.cards)} to={"/collections"}>
                            {realm.collections.map((collection) => (
                                <Go
                                    key={collection.id}
                                    to={collection.href}
                                    className={"pfa-card pfa-back w-[7.6rem] shrink-0"}
                                    style={{ "--back": "#1f3a4a" } as never}
                                >
                                    <span className={"pfa-badge"}>{count(collection.cards)}</span>
                                    <span className={"pfa-card-name pfa-caps text-sm"}>{collection.name}</span>
                                </Go>
                            ))}
                            {/* price alarms lie in the same lane, as the special cards of the round */}
                            {realm.alarms.slice(0, 4).map((alarm) => (
                                <Go
                                    key={alarm.id}
                                    to={alarm.href}
                                    className={
                                        "pfa-card w-[7.6rem] shrink-0 bg-linear-to-b from-[#5a1c14] to-[#1d0b08]"
                                    }
                                >
                                    <span className={"pfa-badge"} style={{ background: "#8f2416" }}>
                                        !
                                    </span>
                                    <span className={"absolute inset-x-2 top-10 text-center"}>
                                        <span className={"pfa-caps block text-xs text-(--gold)"}>Preisalarm</span>
                                        <span className={"pfa-caps mt-1 block text-lg text-(--gold-hi)"}>
                                            {alarm.priceCents === null ? "—" : euro(alarm.priceCents)}
                                        </span>
                                    </span>
                                    <span className={"pfa-card-name text-sm"}>{alarm.name}</span>
                                </Go>
                            ))}
                        </Lane>

                        <Lane
                            order={3}
                            glyph={"✥"}
                            label={"Die Gilde"}
                            score={count(realm.fresh.length)}
                            to={"/global/decks"}
                        >
                            {realm.fresh.map((deck) => (
                                <Card key={deck.id} deck={deck} className={"w-[7.6rem] shrink-0"} />
                            ))}
                            <Go to={"/global/decks"} className={"pfa-slot pfa-caps w-[7.6rem] shrink-0 text-sm"}>
                                <span>
                                    <span className={"block text-3xl"}>→</span>Alle Decks
                                </span>
                            </Go>
                        </Lane>
                    </main>

                    {/* ── the piles ── */}
                    <aside
                        className={
                            "pf-rise flex flex-wrap items-center justify-around gap-6 max-xl:col-span-full xl:flex-col xl:justify-center"
                        }
                        style={{ "--i": 4 } as never}
                    >
                        <Go to={"/collections"} className={"flex flex-col items-center gap-4 text-center"}>
                            <span className={"pfa-card pfa-back pfa-pile w-24"} />
                            <span className={"leading-tight"}>
                                <span className={"pfa-caps block text-xl text-(--gold-hi)"}>{count(realm.cards)}</span>
                                <span className={"text-sm opacity-75"}>Karten · {euro(realm.valueCents)}</span>
                            </span>
                        </Go>
                        <Go to={"/game-utils/life-tracker"} className={"pfa-coin"}>
                            <span>
                                <span className={"block text-2xl"}>♥</span>
                                Runde
                                <br />
                                starten
                            </span>
                        </Go>
                    </aside>
                </div>

                {/* ── the hand: where to go next ── */}
                <nav className={"flex justify-start overflow-x-auto px-6 pt-10 pb-14 sm:justify-center"}>
                    {SECTIONS.map((section, index) => (
                        <Go
                            key={section.to}
                            to={section.to}
                            on={index === 0}
                            title={section.label}
                            className={"pfa-card pfa-hand-card bg-linear-to-b from-[#3b2a1c] to-[#17100a]"}
                            style={
                                {
                                    "--r": `${(index - middle) * 3}deg`,
                                    "--y": `${(index - middle) ** 2 * 2.2}px`,
                                } as never
                            }
                        >
                            <span className={"absolute inset-x-0 top-[22%] text-center text-3xl text-(--gold-hi)"}>
                                {section.glyph}
                            </span>
                            <span className={"pfa-card-name pfa-caps text-[0.68rem] hyphens-auto"}>
                                {section.label}
                            </span>
                        </Go>
                    ))}
                </nav>
            </div>
        </div>
    );
}

function Lane(props: { order: number; glyph: string; label: string; score: string; to: string; children: ReactNode }) {
    return (
        <section className={"pfa-lane pf-rise flex flex-1 items-stretch"} style={{ "--i": props.order } as never}>
            <Go
                to={props.to}
                className={
                    "flex w-24 shrink-0 flex-col items-center justify-center gap-2 border-r border-(--gold)/20 p-2 text-center hover:bg-(--gold)/10"
                }
            >
                <span className={"pfa-token"}>{props.score}</span>
                <span className={"pfa-caps text-xs leading-tight text-(--gold)"}>
                    {props.glyph} {props.label}
                </span>
            </Go>
            <div className={"flex min-w-0 flex-1 items-center gap-4 overflow-x-auto px-4 py-4"}>{props.children}</div>
        </section>
    );
}

function Card({ deck, className, big }: { deck: RealmDeck; className?: string; big?: boolean }) {
    return (
        <Go to={deck.href} className={`pfa-card ${className ?? ""}`} title={deck.commander ?? deck.name}>
            {deck.art !== null ? (
                <img
                    src={deck.art}
                    alt={""}
                    loading={"lazy"}
                    className={"absolute inset-0 size-full object-cover"}
                    style={{ objectPosition: deck.artPos }}
                />
            ) : (
                <span className={"pfa-back absolute inset-0"} />
            )}
            <span className={"pfa-badge"}>{deck.cards}</span>
            <span className={"pfa-card-name"}>
                <span className={`pfa-caps block ${big ? "text-lg" : "text-sm"}`}>{deck.name}</span>
                {big && deck.commander !== null && (
                    <span className={"block truncate text-sm italic opacity-80"}>{deck.commander}</span>
                )}
                <span className={"mt-1 flex justify-center"}>
                    <Pips colors={deck.colors} className={big ? "size-4" : "size-3"} />
                </span>
            </span>
        </Go>
    );
}
