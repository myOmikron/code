// PROTOTYPE — throwaway. Variant C, "Spielleiterschirm": the home page is a
// three-fold game master's screen standing on the tavern table. Left panel the
// party (your decks with hit-point bars), middle the encounter (the deck in
// progress, its progress rolled on a d20), right the random tables (alarms,
// community decks). Navigation is a strip of tabs above the screen.
import type { ReactNode } from "react";
import type { Realm } from "./realm";
import { count, euro, share } from "./realm";
import { Go, Pips, SECTIONS } from "./shared";

export function VariantScreen({ realm }: { realm: Realm }) {
    const { lead } = realm;

    return (
        <div className={"pfc pf-table fixed inset-0 z-40 overflow-x-hidden overflow-y-auto"}>
            <div className={"pf-candle"} />
            <div className={"relative mx-auto max-w-[100rem] px-3 pt-5 pb-24 sm:px-6"}>
                <header className={"flex flex-wrap items-center justify-between gap-x-6 gap-y-3"}>
                    <Go to={"/home"} className={"pfc-display text-4xl text-(--gold-hi)"}>
                        Planarium
                    </Go>
                    <Go to={"/profile"} className={"italic hover:text-white"}>
                        Spielleitung: {realm.name}
                    </Go>
                </header>
                <nav className={"mt-3 flex gap-2 overflow-x-auto pb-2"}>
                    {SECTIONS.map((section, index) => (
                        <Go key={section.to} to={section.to} on={index === 0} className={"pfc-tab"}>
                            {section.label}
                        </Go>
                    ))}
                </nav>

                <div className={"pfc-fold mt-5 grid gap-4 xl:grid-cols-[1fr_1.25fr_1fr] xl:gap-0"}>
                    {/* ── the party ── */}
                    <Panel title={"Die Heldengruppe"} order={1}>
                        <ul className={"flex flex-col gap-3"}>
                            {realm.decks.slice(0, 5).map((deck) => (
                                <li key={deck.id}>
                                    <Go to={deck.href} className={"group flex items-center gap-3"}>
                                        <span
                                            className={
                                                "size-14 shrink-0 overflow-hidden rounded-sm border-2 border-(--gold) bg-black"
                                            }
                                        >
                                            {deck.art !== null && (
                                                <img
                                                    src={deck.art}
                                                    alt={""}
                                                    loading={"lazy"}
                                                    className={"size-full object-cover"}
                                                    style={{ objectPosition: deck.artPos }}
                                                />
                                            )}
                                        </span>
                                        <span className={"min-w-0 flex-1"}>
                                            <span className={"flex items-center justify-between gap-2"}>
                                                <span className={"truncate font-semibold group-hover:text-white"}>
                                                    {deck.name}
                                                </span>
                                                <Pips colors={deck.colors} className={"size-3.5"} />
                                            </span>
                                            <span className={"pfc-hp mt-1 block"}>
                                                <span style={{ width: `${share(deck) * 100}%` }} />
                                            </span>
                                            <span className={"flex justify-between text-sm opacity-75"}>
                                                <span className={"truncate italic"}>
                                                    {deck.commander ?? deck.format}
                                                </span>
                                                <span className={"shrink-0 tabular-nums"}>
                                                    {deck.cards}
                                                    {deck.target !== null && ` / ${deck.target}`}
                                                </span>
                                            </span>
                                        </span>
                                    </Go>
                                </li>
                            ))}
                        </ul>
                        <Go to={"/decks"} className={"mt-4 inline-block underline hover:text-white"}>
                            alle {realm.decks.length} Decks
                        </Go>
                    </Panel>

                    {/* ── the encounter ── */}
                    <Panel title={lead !== null && share(lead) < 1 ? "Laufende Begegnung" : "Jüngstes Deck"} order={0}>
                        {lead !== null && (
                            <div className={"flex flex-col gap-4"}>
                                <Go
                                    to={lead.href}
                                    className={"relative block aspect-[16/9] border-2 border-(--gold) bg-black"}
                                >
                                    {lead.art !== null && (
                                        <img
                                            src={lead.art}
                                            alt={""}
                                            className={"size-full object-cover"}
                                            style={{ objectPosition: lead.artPos }}
                                        />
                                    )}
                                    {lead.target !== null && (
                                        <D20
                                            value={Math.round(share(lead) * 20)}
                                            className={"absolute -right-4 -bottom-6 w-24"}
                                        />
                                    )}
                                </Go>
                                <div>
                                    <h1 className={"pfc-display text-4xl text-(--gold-hi)"}>{lead.name}</h1>
                                    <p className={"flex flex-wrap items-center gap-2 italic"}>
                                        <Pips colors={lead.colors} />
                                        {lead.commander ?? lead.format}
                                    </p>
                                </div>
                                <div
                                    className={"pfc-vellum grid grid-cols-3 divide-x divide-black/20 py-2 text-center"}
                                >
                                    <Stat
                                        label={"Karten"}
                                        value={`${lead.cards}${lead.target !== null ? ` / ${lead.target}` : ""}`}
                                    />
                                    <Stat label={"Wert"} value={euro(lead.priceCents)} />
                                    <Stat label={"Format"} value={lead.format} />
                                </div>
                                <div className={"flex flex-wrap items-center gap-4"}>
                                    <Go to={lead.href} className={"pfc-btn"}>
                                        Weiterbauen
                                    </Go>
                                    <Go to={"/game-utils/life-tracker"} className={"underline hover:text-white"}>
                                        ♥ Lebenszähler
                                    </Go>
                                    <Go to={"/scan"} className={"underline hover:text-white"}>
                                        ✦ Karten scannen
                                    </Go>
                                </div>
                            </div>
                        )}
                    </Panel>

                    {/* ── the random tables ── */}
                    <Panel title={"Tabellen"} order={2}>
                        <div className={"flex flex-col gap-4"}>
                            <Table die={"W6"} title={"Preisalarme"} to={"/watch-lists"}>
                                {realm.alarms.length === 0 && <p className={"px-2 py-1 italic"}>Nichts gewürfelt.</p>}
                                {realm.alarms.slice(0, 6).map((alarm, index) => (
                                    <Go key={alarm.id} to={alarm.href} className={"pfc-trow flex gap-3 px-2 py-0.5"}>
                                        <span className={"w-4 font-semibold"}>{index + 1}</span>
                                        <span className={"min-w-0 flex-1 truncate"}>{alarm.name}</span>
                                        <span className={"font-semibold tabular-nums"}>
                                            {alarm.priceCents === null ? "—" : euro(alarm.priceCents)}
                                        </span>
                                    </Go>
                                ))}
                            </Table>
                            <Table die={"W4"} title={"Neues aus der Gilde"} to={"/global/decks"}>
                                {realm.fresh.map((deck, index) => (
                                    <Go
                                        key={deck.id}
                                        to={deck.href}
                                        className={"pfc-trow flex items-center gap-3 px-2 py-0.5"}
                                    >
                                        <span className={"w-4 font-semibold"}>{index + 1}</span>
                                        <span className={"min-w-0 flex-1 truncate"}>{deck.name}</span>
                                        <Pips colors={deck.colors} className={"size-3.5"} />
                                    </Go>
                                ))}
                            </Table>
                            <Table die={"∑"} title={"Schatzkammer"} to={"/collections"}>
                                {realm.collections.map((collection) => (
                                    <Go
                                        key={collection.id}
                                        to={collection.href}
                                        className={"pfc-trow flex gap-3 px-2 py-0.5"}
                                    >
                                        <span className={"min-w-0 flex-1 truncate"}>{collection.name}</span>
                                        <span className={"tabular-nums"}>{count(collection.cards)}</span>
                                    </Go>
                                ))}
                                <div className={"flex gap-3 border-t border-black/30 px-2 py-0.5 font-semibold"}>
                                    <span className={"flex-1"}>Gesamt · {count(realm.cards)} Karten</span>
                                    <span className={"tabular-nums"}>{euro(realm.valueCents)}</span>
                                </div>
                            </Table>
                        </div>
                    </Panel>
                </div>
            </div>
        </div>
    );
}

function Panel({ title, order, children }: { title: string; order: number; children: ReactNode }) {
    return (
        <section className={"pfc-panel pf-rise"} style={{ "--i": order } as never}>
            <h2 className={"pfc-display mb-4 border-b border-(--gold)/40 pb-1 text-center text-2xl text-(--gold)"}>
                {title}
            </h2>
            {children}
        </section>
    );
}

function Table(props: { die: string; title: string; to: string; children: ReactNode }) {
    return (
        <div className={"pfc-vellum p-3"}>
            <Go to={props.to} className={"mb-1 flex items-baseline gap-2 border-b-2 border-[#6d1c10]/60"}>
                <span className={"pfc-display text-xl"}>{props.die}</span>
                <span className={"pfc-display flex-1 text-xl"}>{props.title}</span>
                <span className={"text-sm"}>→</span>
            </Go>
            {props.children}
        </div>
    );
}

function Stat({ label, value }: { label: string; value: string }) {
    return (
        <div className={"px-2"}>
            <div className={"truncate text-xl font-semibold"}>{value}</div>
            <div className={"text-sm tracking-wide uppercase opacity-70"}>{label}</div>
        </div>
    );
}

/** A twenty-sided die showing how far the deck is, out of twenty */
function D20({ value, className }: { value: number; className?: string }) {
    return (
        <svg viewBox={"0 0 100 100"} className={className} style={{ filter: "drop-shadow(0 6px 6px #000)" }}>
            <polygon
                points={"50,3 91,26 91,74 50,97 9,74 9,26"}
                fill={"#8f2416"}
                stroke={"#f0d898"}
                strokeWidth={2.5}
            />
            <polygon points={"50,22 76,66 24,66"} fill={"#b53a26"} stroke={"#f0d898"} strokeWidth={1.5} />
            <g stroke={"#f0d898"} strokeWidth={1.2} opacity={0.7}>
                <path
                    d={"M50 3 L50 22 M9 26 L50 22 L91 26 M9 26 L24 66 L9 74 M91 26 L76 66 L91 74 M24 66 L50 97 L76 66"}
                    fill={"none"}
                />
            </g>
            <text
                x={50}
                y={58}
                textAnchor={"middle"}
                fontFamily={"Grenze Gotisch, serif"}
                fontSize={26}
                fontWeight={700}
                fill={"#fff3d2"}
            >
                {value}
            </text>
        </svg>
    );
}
