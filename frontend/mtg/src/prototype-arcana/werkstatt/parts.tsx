// PROTOTYPE — throwaway. Small panes the three Werkstatt pages share: the deck
// inspector, the Orakel log, the curve and the colour weight.
import type { ArcanaDeck } from "../data";
import { count, euro, share } from "../data";
import { MANA_HUE, Mana, Sigil, runes } from "../sigil";
import { useOracle } from "./state";

/** One deck, for the inspector */
export function DeckInspector({ deck }: { deck: ArcanaDeck | null }) {
    if (deck === null) return <p className={"px-4 py-3 text-[var(--ws-faint)]"}>Nichts gewählt.</p>;
    return (
        <div className={"space-y-4 px-4 pb-6"}>
            {deck.card ? (
                <img src={deck.card} alt={deck.commander ?? deck.name} className={"ws-card w-full"} />
            ) : (
                <div className={"ws-frame grid aspect-[63/88] place-items-center text-[var(--ws-gold)]"}>
                    <Sigil seed={deck.name} colors={deck.colors} size={"70%"} ring />
                </div>
            )}
            <div className={"flex items-start gap-3"}>
                <Sigil
                    seed={deck.name}
                    colors={deck.colors}
                    size={38}
                    stroke={2}
                    className={"shrink-0 text-[var(--ws-gold)]"}
                />
                <div className={"min-w-0"}>
                    <div className={"ws-heading truncate"}>{deck.name}</div>
                    <div className={"ws-italic truncate text-[var(--ws-dim)]"}>
                        {deck.commander ?? "ohne Kommandeur"}
                    </div>
                </div>
            </div>
            <dl className={"grid grid-cols-[auto_1fr] gap-x-4 gap-y-1"}>
                <dt className={"ws-label"}>Format</dt>
                <dd>{deck.format}</dd>
                <dt className={"ws-label"}>Karten</dt>
                <dd className={"tabular-nums"}>
                    {deck.cards}
                    {deck.target ? ` / ${deck.target}` : ""}
                </dd>
                <dt className={"ws-label"}>Wert</dt>
                <dd className={"tabular-nums"}>{euro(deck.priceCents)}</dd>
                <dt className={"ws-label"}>Farben</dt>
                <dd>
                    <Mana symbols={deck.colors} className={"size-3.5"} />
                </dd>
                {deck.folder && (
                    <>
                        <dt className={"ws-label"}>Regal</dt>
                        <dd>{deck.folder}</dd>
                    </>
                )}
            </dl>
            <div>
                <div className={"ws-label mb-1"}>Fortschritt</div>
                <div className={"h-1 bg-[var(--ws-line)]"}>
                    <div className={"h-full bg-[var(--ws-gold)]"} style={{ width: `${share(deck) * 100}%` }} />
                </div>
            </div>
            <p className={"break-all text-[var(--ws-faint)]"}>{runes(deck.name)}</p>
        </div>
    );
}

/** The Orakel: everything that happened in this session */
export function OracleLog() {
    const entries = useOracle();
    const time = new Intl.DateTimeFormat("de-DE", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
    return (
        <ol className={"px-3 py-1"}>
            {entries.length === 0 && (
                <li className={"text-[var(--ws-faint)]"}>[orakel] wartet auf das erste Zeichen …</li>
            )}
            {entries.map((entry, i) => (
                <li key={`${entry.at}-${i}`} className={"flex gap-3 whitespace-nowrap"}>
                    <span className={"text-[var(--ws-faint)]"}>{time.format(entry.at)}</span>
                    <span
                        className={
                            entry.kind === "add"
                                ? "text-[#8fd6a6]"
                                : entry.kind === "remove"
                                  ? "text-[#e08a7a]"
                                  : entry.kind === "nav"
                                    ? "text-[var(--ws-lilac)]"
                                    : "text-[var(--ws-dim)]"
                        }
                    >
                        [{entry.kind}]
                    </span>
                    <span className={"truncate"}>{entry.text}</span>
                </li>
            ))}
        </ol>
    );
}

/** The mana curve as bars, with the colour weight beside it */
export function CurvePanel({ curve, devotion }: { curve: Array<number>; devotion: Record<string, number> }) {
    const top = Math.max(1, ...curve);
    const total = Math.max(
        1,
        Object.values(devotion).reduce((sum, n) => sum + n, 0),
    );
    return (
        <div className={"flex h-full flex-wrap items-end gap-x-10 gap-y-4 px-5 pt-2 pb-3"}>
            <div className={"flex h-full min-h-24 items-end gap-2"}>
                {curve.map((n, mv) => (
                    <div key={mv} className={"flex h-full w-7 flex-col items-center justify-end gap-1"}>
                        <span className={"text-[10.5px] text-[var(--ws-dim)] tabular-nums"}>{n}</span>
                        <div
                            className={"w-full border border-[var(--ws-gold-dim)] bg-[rgb(216_181_107/0.18)]"}
                            style={{ height: `calc(${(n / top) * 100}% - 34px)`, minHeight: n > 0 ? 3 : 1 }}
                        />
                        <span className={"text-[10.5px] text-[var(--ws-faint)]"}>{mv === 7 ? "7+" : mv}</span>
                    </div>
                ))}
            </div>
            <div className={"min-w-48 flex-1 space-y-1.5 self-center"}>
                {(["W", "U", "B", "R", "G"] as const).map((color) => (
                    <div key={color} className={"flex items-center gap-2"}>
                        <img src={`/card-symbols/${color}.svg`} alt={color} className={"size-3.5"} />
                        <div className={"h-1.5 flex-1 bg-[var(--ws-line)]"}>
                            <div
                                className={"h-full"}
                                style={{
                                    width: `${((devotion[color] ?? 0) / total) * 100}%`,
                                    background: MANA_HUE[color],
                                }}
                            />
                        </div>
                        <span className={"w-8 text-right text-[var(--ws-dim)] tabular-nums"}>
                            {count(devotion[color] ?? 0)}
                        </span>
                    </div>
                ))}
            </div>
        </div>
    );
}

/** A plain table panel of notes */
export function Notes({ items }: { items: Array<{ level: "ok" | "warn" | "info"; text: string }> }) {
    return (
        <ul className={"px-3 py-1"}>
            {items.map((item, i) => (
                <li key={i} className={"ws-row"}>
                    <span
                        className={
                            item.level === "ok"
                                ? "text-[#8fd6a6]"
                                : item.level === "warn"
                                  ? "text-[var(--ws-gold)]"
                                  : "text-[var(--ws-lilac)]"
                        }
                    >
                        {item.level === "ok" ? "ᛟ" : item.level === "warn" ? "ᚾ" : "ᛁ"}
                    </span>
                    <span>{item.text}</span>
                </li>
            ))}
        </ul>
    );
}
