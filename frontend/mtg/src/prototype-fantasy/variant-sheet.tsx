// PROTOTYPE — throwaway. Variant B, "Heldenbogen": the home page is a tabletop
// character sheet lying on the tavern table. The numbers are ability scores, the
// navigation is the skill list with its bubbles, the deck in progress is the active
// quest, and decks, collections and alarms are the sheet's tables and boxes.
import type { ReactNode } from "react";
import type { Realm } from "./realm";
import { count, euro, share } from "./realm";
import { Go, Pips, SECTIONS } from "./shared";

export function VariantSheet({ realm }: { realm: Realm }) {
    const { lead } = realm;
    const open = realm.decks.filter((deck) => share(deck) < 1).length;

    return (
        <div className={"pfb pf-table fixed inset-0 z-40 overflow-y-auto"}>
            <div className={"pf-candle"} />
            <div className={"relative mx-auto max-w-6xl px-2 pt-6 pb-24 sm:px-6"}>
                <div
                    className={"pfb-sheet pf-rise flex flex-col gap-6 p-5 sm:p-9"}
                    style={{ transform: "rotate(-0.3deg)" }}
                >
                    {/* ── the sheet's head: who this is ── */}
                    <header className={"grid items-end gap-x-8 gap-y-4 md:grid-cols-[1fr_1.4fr]"}>
                        <Go to={"/profile"} className={"block"}>
                            <div className={"pfb-field pfb-num truncate text-4xl"}>{realm.name}</div>
                            <div className={"pfb-label"}>Charaktername</div>
                        </Go>
                        <div className={"grid grid-cols-3 gap-x-5 gap-y-2"}>
                            <Field label={"Klasse & Stufe"} value={`Deckschmied ${realm.decks.length}`} />
                            <Field label={"Gilde"} value={"Planarium"} />
                            <Field label={"Hort"} value={euro(realm.valueCents)} />
                        </div>
                    </header>

                    <div className={"grid gap-6 lg:grid-cols-[12rem_minmax(0,1fr)_17rem]"}>
                        {/* ── ability scores and skills ── */}
                        <div className={"flex flex-col gap-5"}>
                            <div className={"grid grid-cols-4 gap-3 lg:grid-cols-2"}>
                                <Ability
                                    to={"/decks"}
                                    label={"Decks"}
                                    value={count(realm.decks.length)}
                                    mod={`${open} offen`}
                                />
                                <Ability
                                    to={"/collections"}
                                    label={"Karten"}
                                    value={count(realm.cards)}
                                    mod={`${realm.collections.length} Truhen`}
                                />
                                <Ability
                                    to={"/collections"}
                                    label={"Hort"}
                                    value={count(Math.round(realm.valueCents / 100))}
                                    mod={"Euro"}
                                />
                                <Ability
                                    to={"/watch-lists"}
                                    label={"Alarme"}
                                    value={count(realm.alarms.length)}
                                    mod={"Preise"}
                                />
                            </div>

                            <nav className={"pfb-box"}>
                                <ul className={"flex flex-col gap-1"}>
                                    {SECTIONS.map((section, index) => (
                                        <li key={section.to}>
                                            <Go
                                                to={section.to}
                                                on={index === 0}
                                                className={"flex items-center gap-2 hover:text-(--red)"}
                                            >
                                                <span className={"pfb-bubble"} />
                                                <span className={"border-b border-(--ink)/30 leading-tight"}>
                                                    {section.label}
                                                </span>
                                            </Go>
                                        </li>
                                    ))}
                                </ul>
                                <div className={"pfb-label"}>Fertigkeiten</div>
                            </nav>
                        </div>

                        {/* ── the active quest and the deck table ── */}
                        <div className={"flex min-w-0 flex-col gap-6"}>
                            {lead !== null && (
                                <section className={"pfb-box"}>
                                    <div className={"grid gap-4 sm:grid-cols-[11rem_1fr]"}>
                                        <Go
                                            to={lead.href}
                                            className={
                                                "block aspect-[4/3] border-2 border-(--ink) bg-(--ink) p-0.5 sm:aspect-auto"
                                            }
                                        >
                                            {lead.art !== null && (
                                                <img
                                                    src={lead.art}
                                                    alt={""}
                                                    className={"size-full object-cover"}
                                                    style={{ objectPosition: lead.artPos }}
                                                />
                                            )}
                                        </Go>
                                        <div className={"flex min-w-0 flex-col gap-2"}>
                                            <h1 className={"pfb-num truncate text-2xl sm:text-3xl"}>{lead.name}</h1>
                                            <p className={"flex flex-wrap items-center gap-2 italic"}>
                                                <Pips colors={lead.colors} />
                                                {lead.commander ?? lead.format}
                                            </p>
                                            <div className={"flex flex-wrap items-end gap-4"}>
                                                <div className={"pfb-ability px-4"}>
                                                    <span className={"pfb-num text-2xl"}>
                                                        {lead.cards}
                                                        {lead.target !== null && (
                                                            <span className={"text-base opacity-60"}>
                                                                {" "}
                                                                / {lead.target}
                                                            </span>
                                                        )}
                                                    </span>
                                                    <span className={"pfb-label"}>Karten</span>
                                                </div>
                                                <div className={"pfb-ability px-4"}>
                                                    <span className={"pfb-num text-2xl"}>{euro(lead.priceCents)}</span>
                                                    <span className={"pfb-label"}>Wert</span>
                                                </div>
                                                <Go to={lead.href} className={"pfb-stamp mb-1"}>
                                                    Weiterbauen
                                                </Go>
                                            </div>
                                        </div>
                                    </div>
                                    <div className={"pfb-label"}>
                                        {share(lead) < 1 ? "Aktuelle Quest" : "Jüngstes Deck"}
                                    </div>
                                </section>
                            )}

                            <section>
                                <h2 className={"pfb-h flex items-baseline justify-between"}>
                                    Decks
                                    <Go to={"/decks"} className={"text-sm font-normal underline"}>
                                        alle {realm.decks.length}
                                    </Go>
                                </h2>
                                <div className={"pfb-label grid grid-cols-[1fr_5rem_3rem_5.5rem] gap-2 px-2 pt-1"}>
                                    <span>Name</span>
                                    <span>Farben</span>
                                    <span className={"text-right"}>Karten</span>
                                    <span className={"text-right"}>Wert</span>
                                </div>
                                <div>
                                    {realm.rest.map((deck) => (
                                        <Go
                                            key={deck.id}
                                            to={deck.href}
                                            className={
                                                "pfb-row grid grid-cols-[1fr_5rem_3rem_5.5rem] items-center gap-2 px-2 py-1"
                                            }
                                        >
                                            <span className={"min-w-0"}>
                                                <span className={"block truncate font-bold"}>{deck.name}</span>
                                                <span className={"block truncate text-sm italic opacity-75"}>
                                                    {deck.commander ?? deck.format}
                                                </span>
                                            </span>
                                            <Pips colors={deck.colors} className={"size-3.5"} />
                                            <span className={"text-right tabular-nums"}>{deck.cards}</span>
                                            <span className={"text-right tabular-nums"}>{euro(deck.priceCents)}</span>
                                        </Go>
                                    ))}
                                </div>
                            </section>
                        </div>

                        {/* ── equipment, alarms, rumours ── */}
                        <div className={"flex flex-col gap-6"}>
                            <Box label={"Ausrüstung · Sammlung"}>
                                {realm.collections.map((collection) => (
                                    <Go
                                        key={collection.id}
                                        to={collection.href}
                                        className={"pfb-row flex justify-between gap-2 px-2 py-0.5"}
                                    >
                                        <span className={"truncate"}>{collection.name}</span>
                                        <span className={"tabular-nums"}>{count(collection.cards)}</span>
                                    </Go>
                                ))}
                            </Box>
                            <Box label={"Preisalarme"}>
                                {realm.alarms.length === 0 && <p className={"italic"}>Keine.</p>}
                                {realm.alarms.slice(0, 4).map((alarm) => (
                                    <Go
                                        key={alarm.id}
                                        to={alarm.href}
                                        className={"pfb-row flex justify-between gap-2 px-2 py-0.5"}
                                    >
                                        <span className={"truncate"}>{alarm.name}</span>
                                        <span className={"font-bold text-(--red) tabular-nums"}>
                                            {alarm.priceCents === null ? "—" : euro(alarm.priceCents)}
                                        </span>
                                    </Go>
                                ))}
                            </Box>
                            <Box label={"Gerüchte aus der Gilde"}>
                                {realm.fresh.map((deck) => (
                                    <Go
                                        key={deck.id}
                                        to={deck.href}
                                        className={"pfb-row flex items-center gap-2 px-2 py-1"}
                                    >
                                        <span className={"size-8 shrink-0 border border-(--ink) bg-(--ink)"}>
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
                                        <span className={"min-w-0 flex-1 leading-tight"}>
                                            <span className={"block truncate font-bold"}>{deck.name}</span>
                                            <span className={"block truncate text-sm italic opacity-75"}>
                                                {deck.owner !== null ? `von ${deck.owner}` : deck.format}
                                            </span>
                                        </span>
                                    </Go>
                                ))}
                                <Go to={"/global/decks"} className={"mt-1 block px-2 text-sm underline"}>
                                    alle Decks entdecken
                                </Go>
                            </Box>
                            <Go to={"/game-utils/life-tracker"} className={"pfb-stamp justify-center"}>
                                ♥ Lebenszähler
                            </Go>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

function Field({ label, value }: { label: string; value: string }) {
    return (
        <div className={"min-w-0"}>
            <div className={"pfb-field truncate"}>{value}</div>
            <div className={"pfb-label"}>{label}</div>
        </div>
    );
}

function Ability(props: { to: string; label: string; value: string; mod: string }) {
    return (
        <Go to={props.to} className={"pfb-ability"}>
            <span className={"pfb-label"}>{props.label}</span>
            <span className={"pfb-num text-2xl leading-tight"}>{props.value}</span>
            <span className={"pfb-mod"}>{props.mod}</span>
        </Go>
    );
}

function Box({ label, children }: { label: string; children: ReactNode }) {
    return (
        <section className={"pfb-box"}>
            <div>{children}</div>
            <div className={"pfb-label"}>{label}</div>
        </section>
    );
}
