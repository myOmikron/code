// PROTOTYPE — throwaway. The Werkstatt's frame, shared by all three pages: activity
// bar, primary sidebar, editor with tabs, inspector, bottom panel, status bar and
// the command palette. Pages fill the slots; the frame owns the layout.
import { useNavigate } from "@tanstack/react-router";
import { useContext, useEffect, useMemo, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent, ReactNode } from "react";
import type { ArcanaDeck } from "../data";
import { ArcanaVariant, Go, Sigil, runes } from "../sigil";
import type { EditorTab, Layout } from "./state";
import { oracle, useLayout, useTabs, useWide } from "./state";
import "./werkstatt.css";

export type Command = { id: string; label: string; hint?: string; run: () => void };
export type PanelTab = { id: string; label: string; content: ReactNode };

/** A rune in a small geometric frame — the Werkstatt's icon */
export function RuneIcon({ rune, active = false }: { rune: string; active?: boolean }) {
    return (
        <span className={"ws-rune"} data-on={active ? "true" : undefined}>
            <svg viewBox={"0 0 24 24"} aria-hidden={true}>
                <path d={"M12 1.5 22.5 12 12 22.5 1.5 12Z"} />
            </svg>
            <span>{rune}</span>
        </span>
    );
}

/** A drag handle between two panes */
function Splitter(props: {
    axis: "x" | "y";
    value: number;
    set: (value: number) => void;
    min: number;
    max: number;
    /** The pane grows when the pointer moves left/up */
    invert?: boolean;
}) {
    const start = useRef<{ at: number; value: number } | null>(null);
    const down = (event: ReactPointerEvent<HTMLDivElement>) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        start.current = { at: props.axis === "x" ? event.clientX : event.clientY, value: props.value };
    };
    const move = (event: ReactPointerEvent<HTMLDivElement>) => {
        if (start.current === null) return;
        const delta = (props.axis === "x" ? event.clientX : event.clientY) - start.current.at;
        const next = start.current.value + (props.invert ? -delta : delta);
        props.set(Math.max(props.min, Math.min(props.max, Math.round(next))));
    };
    return (
        <div
            role={"separator"}
            aria-orientation={props.axis === "x" ? "vertical" : "horizontal"}
            className={props.axis === "x" ? "ws-split-x" : "ws-split-y"}
            onPointerDown={down}
            onPointerMove={move}
            onPointerUp={() => (start.current = null)}
            onDoubleClick={() => props.set(Math.round((props.min + props.max) / 2))}
        />
    );
}

export { Splitter };

/** A sidebar section with a collapsible heading, like VS Code's */
export function Section(props: { title: string; children: ReactNode; open?: boolean; actions?: ReactNode }) {
    const [open, setOpen] = useState(props.open ?? true);
    return (
        <section className={"ws-section"}>
            <header>
                <button onClick={() => setOpen(!open)} aria-expanded={open}>
                    <span className={"ws-caret"} data-open={open ? "true" : undefined}>
                        ›
                    </span>
                    {props.title}
                </button>
                {props.actions}
            </header>
            {open && <div className={"pb-2"}>{props.children}</div>}
        </section>
    );
}

/** The decks by shelf, as a tree */
export function Explorer(props: {
    decks: Array<ArcanaDeck>;
    active?: string | null;
    onPick: (deck: ArcanaDeck) => void;
}) {
    const shelves = useMemo(() => {
        const names = [...new Set(props.decks.map((deck) => deck.folder ?? "Ohne Regal"))];
        return names.map((name) => ({
            name,
            decks: props.decks.filter((deck) => (deck.folder ?? "Ohne Regal") === name),
        }));
    }, [props.decks]);
    const [closed, setClosed] = useState<Array<string>>([]);
    return (
        <ul className={"ws-tree"}>
            {shelves.map((shelf) => {
                const open = !closed.includes(shelf.name);
                return (
                    <li key={shelf.name}>
                        <button
                            className={"ws-tree-row"}
                            onClick={() =>
                                setClosed(open ? [...closed, shelf.name] : closed.filter((name) => name !== shelf.name))
                            }
                        >
                            <span className={"ws-caret"} data-open={open ? "true" : undefined}>
                                ›
                            </span>
                            <span className={"text-[var(--ws-gold)]"}>ᚱ</span>
                            <span className={"truncate"}>{shelf.name}</span>
                            <span className={"ml-auto text-[var(--ws-faint)]"}>{shelf.decks.length}</span>
                        </button>
                        {open && (
                            <ul>
                                {shelf.decks.map((deck) => (
                                    <li key={deck.id}>
                                        <button
                                            className={"ws-tree-row pl-7"}
                                            data-on={props.active === deck.id ? "true" : undefined}
                                            onClick={() => props.onPick(deck)}
                                            title={deck.commander ?? deck.name}
                                        >
                                            <Sigil seed={deck.name} colors={deck.colors} size={15} stroke={3} />
                                            <span className={"truncate"}>{deck.name}</span>
                                            <span className={"ml-auto text-[var(--ws-faint)] tabular-nums"}>
                                                {deck.cards}
                                            </span>
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </li>
                );
            })}
        </ul>
    );
}

/** @returns a function that moves to a route, keeping the variant */
export function useGo() {
    const navigate = useNavigate();
    const variant = useContext(ArcanaVariant) ?? "D";
    return (href: string) => {
        oracle(`öffne ${href}`, "nav");
        void navigate({ to: href as "/home", search: { variant } as never });
    };
}

const LINKS = [
    { to: "/collections", label: "Sammlung", rune: "ᚲ" },
    { to: "/watch-lists", label: "Beobachtung", rune: "ᛁ" },
    { to: "/global/decks", label: "Entdecken", rune: "ᛖ" },
    { to: "/tournaments", label: "Turniere", rune: "ᛏ" },
    { to: "/game-utils", label: "Spieltisch", rune: "ᛋ" },
    { to: "/scan", label: "Scanner", rune: "ᛊ" },
];

const VIEWS: Array<{ id: Layout["view"]; label: string; rune: string }> = [
    { id: "explorer", label: "Explorer", rune: "ᛞ" },
    { id: "suche", label: "Suche", rune: "ᛉ" },
    { id: "schatz", label: "Schatzkammer", rune: "ᚠ" },
];

/** The command palette: a filtered list of commands, run with Enter */
function Palette(props: {
    commands: Array<Command>;
    extra?: (query: string) => Array<Command>;
    close: () => void;
    initial: string;
}) {
    const [query, setQuery] = useState(props.initial);
    const [index, setIndex] = useState(0);
    const field = useRef<HTMLInputElement>(null);
    useEffect(() => field.current?.focus(), []);

    const needle = query.trim().toLowerCase();
    const list = [
        ...(props.extra?.(query) ?? []),
        ...props.commands.filter(
            (command) => needle === "" || command.label.toLowerCase().includes(needle.replace(/^[>+]/, "").trim()),
        ),
    ].slice(0, 14);
    const run = (command: Command | undefined) => {
        if (!command) return;
        props.close();
        oracle(`Befehl: ${command.label}`);
        command.run();
    };

    return (
        <div className={"ws-palette-back"} onPointerDown={props.close}>
            <div className={"ws-palette"} onPointerDown={(event) => event.stopPropagation()}>
                <input
                    ref={field}
                    value={query}
                    onChange={(event) => {
                        setQuery(event.target.value);
                        setIndex(0);
                    }}
                    onKeyDown={(event) => {
                        if (event.key === "Escape") props.close();
                        if (event.key === "ArrowDown") {
                            event.preventDefault();
                            setIndex((index + 1) % Math.max(1, list.length));
                        }
                        if (event.key === "ArrowUp") {
                            event.preventDefault();
                            setIndex((index - 1 + list.length) % Math.max(1, list.length));
                        }
                        if (event.key === "Enter") run(list[index]);
                    }}
                    placeholder={"Befehl, Deckname, oder „+ Kartenname“ …"}
                    className={"ws-input w-full"}
                    spellCheck={false}
                />
                <ul className={"mt-1 max-h-[50svh] overflow-y-auto"}>
                    {list.map((command, i) => (
                        <li key={command.id}>
                            <button
                                className={"ws-palette-row"}
                                data-on={i === index ? "true" : undefined}
                                onPointerEnter={() => setIndex(i)}
                                onClick={() => run(command)}
                            >
                                <span className={"truncate"}>{command.label}</span>
                                {command.hint && <kbd>{command.hint}</kbd>}
                            </button>
                        </li>
                    ))}
                    {list.length === 0 && <li className={"px-3 py-2 text-[var(--ws-faint)]"}>Das Orakel schweigt.</li>}
                </ul>
            </div>
        </div>
    );
}

/**
 * The frame every Werkstatt page sits in.
 *
 * @returns the shell around the page's slots
 */
export function Shell(props: {
    current: EditorTab;
    decks: Array<ArcanaDeck>;
    activeDeck?: string | null;
    /** Explorer pick; defaults to opening the deck */
    onPickDeck?: (deck: ArcanaDeck) => void;
    /** Extra explorer section, e.g. the builder's outline */
    outline?: ReactNode;
    /** What the "Suche" view shows */
    searchView: ReactNode;
    /** What the "Schatzkammer" view shows */
    treasury?: ReactNode;
    editor: ReactNode;
    /** Breadcrumb above the editor */
    crumbs: Array<string>;
    inspector: ReactNode;
    panels: Array<PanelTab>;
    status: ReactNode;
    commands?: Array<Command>;
    paletteExtra?: (query: string) => Array<Command>;
    /** Builder only: the editor can split; the page reads `layout.split` itself */
    splittable?: boolean;
    layout: ReturnType<typeof useLayout>;
}) {
    const [layout, patch] = props.layout;
    const wide = useWide();
    const go = useGo();
    const [tabs, closeTab] = useTabs(props.current);
    const [drawer, setDrawer] = useState<"left" | "right" | "bottom" | null>(null);
    const [palette, setPalette] = useState<string | null>(null);

    const toggle = (pane: "left" | "right" | "bottom") => {
        if (!wide) return setDrawer(drawer === pane ? null : pane);
        patch((now) => ({ [pane]: !now[pane] }));
    };
    const showView = (view: Layout["view"]) => {
        if (!wide) {
            patch({ view });
            return setDrawer(drawer === "left" && layout.view === view ? null : "left");
        }
        patch((now) => (now.left && now.view === view ? { left: false } : { left: true, view }));
    };

    const commands: Array<Command> = [
        { id: "left", label: "Seitenleiste ein/aus", hint: "Strg+B", run: () => toggle("left") },
        { id: "right", label: "Inspektor ein/aus", hint: "Strg+Alt+B", run: () => toggle("right") },
        { id: "bottom", label: "Panel ein/aus", hint: "Strg+J", run: () => toggle("bottom") },
        ...(props.splittable
            ? [
                  {
                      id: "split",
                      label: "Editor teilen ein/aus",
                      hint: "Strg+\\",
                      run: () => patch((now) => ({ split: !now.split })),
                  },
              ]
            : []),
        {
            id: "reset",
            label: "Layout zurücksetzen",
            run: () =>
                patch({
                    left: true,
                    leftW: 260,
                    right: true,
                    rightW: 300,
                    bottom: true,
                    bottomH: 190,
                    split: true,
                    splitW: 520,
                }),
        },
        { id: "home", label: "Gehe zu: Willkommen", run: () => go("/home") },
        { id: "decks", label: "Gehe zu: Alle Decks", run: () => go("/decks") },
        ...props.decks.map((deck) => ({
            id: `deck-${deck.id}`,
            label: `Öffne Deck: ${deck.name}`,
            run: () => go(deck.href),
        })),
        ...LINKS.map((link) => ({ id: link.to, label: `Gehe zu: ${link.label}`, run: () => go(link.to) })),
        ...(props.commands ?? []),
    ];

    useEffect(() => {
        const onKey = (event: KeyboardEvent) => {
            const mod = event.ctrlKey || event.metaKey;
            if (!mod) {
                if (event.key === "Escape") setDrawer(null);
                return;
            }
            const key = event.key.toLowerCase();
            if (key === "k" || key === "p") {
                event.preventDefault();
                setPalette(event.shiftKey || key === "k" ? ">" : "");
            } else if (key === "b" && event.altKey) {
                event.preventDefault();
                toggle("right");
            } else if (key === "b") {
                event.preventDefault();
                toggle("left");
            } else if (key === "j") {
                event.preventDefault();
                toggle("bottom");
            } else if (key === "\\" && props.splittable) {
                event.preventDefault();
                patch((now) => ({ split: !now.split }));
            }
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    });

    const pick = props.onPickDeck ?? ((deck: ArcanaDeck) => go(deck.href));

    const sidebar = (
        <div className={"flex h-full min-h-0 flex-col"}>
            <div className={"ws-pane-title"}>
                <span>{VIEWS.find((view) => view.id === layout.view)?.label}</span>
                <button onClick={() => (wide ? patch({ left: false }) : setDrawer(null))} aria-label={"schließen"}>
                    ×
                </button>
            </div>
            <div className={"min-h-0 flex-1 overflow-y-auto"}>
                {layout.view === "explorer" && (
                    <>
                        {props.outline}
                        <Section title={"Decks"}>
                            <Explorer
                                decks={props.decks}
                                active={props.activeDeck}
                                onPick={(deck) => {
                                    if (!wide) setDrawer(null);
                                    pick(deck);
                                }}
                            />
                        </Section>
                    </>
                )}
                {layout.view === "suche" && props.searchView}
                {layout.view === "schatz" &&
                    (props.treasury ?? (
                        <p className={"px-4 py-3 text-[var(--ws-dim)]"}>
                            Die Schatzkammer öffnet sich auf der{" "}
                            <Go to={"/home"} className={"ws-link"}>
                                Willkommensseite
                            </Go>
                            .
                        </p>
                    ))}
            </div>
        </div>
    );

    const inspector = (
        <div className={"flex h-full min-h-0 flex-col"}>
            <div className={"ws-pane-title"}>
                <span>Inspektor</span>
                <button onClick={() => (wide ? patch({ right: false }) : setDrawer(null))} aria-label={"schließen"}>
                    ×
                </button>
            </div>
            <div className={"min-h-0 flex-1 overflow-y-auto"}>{props.inspector}</div>
        </div>
    );

    const panel = (
        <div className={"flex h-full min-h-0 flex-col"}>
            <div className={"ws-panel-tabs"}>
                {props.panels.map((tab) => (
                    <button
                        key={tab.id}
                        data-on={
                            layout.panel === tab.id ||
                            (!props.panels.some((p) => p.id === layout.panel) && tab === props.panels[0])
                                ? "true"
                                : undefined
                        }
                        onClick={() => patch({ panel: tab.id })}
                    >
                        {tab.label}
                    </button>
                ))}
                <button
                    className={"ml-auto"}
                    onClick={() => (wide ? patch({ bottom: false }) : setDrawer(null))}
                    aria-label={"schließen"}
                >
                    ×
                </button>
            </div>
            <div className={"min-h-0 flex-1 overflow-auto"}>
                {(props.panels.find((tab) => tab.id === layout.panel) ?? props.panels[0])?.content}
            </div>
        </div>
    );

    return (
        <div className={"ws flex h-svh flex-col"}>
            <div className={"flex min-h-0 flex-1"}>
                {/* activity bar */}
                <nav className={"ws-activity"} aria-label={"Aktivitäten"}>
                    {VIEWS.map((view) => (
                        <button
                            key={view.id}
                            title={view.label}
                            onClick={() => showView(view.id)}
                            aria-pressed={layout.view === view.id && (wide ? layout.left : drawer === "left")}
                        >
                            <RuneIcon
                                rune={view.rune}
                                active={layout.view === view.id && (wide ? layout.left : drawer === "left")}
                            />
                        </button>
                    ))}
                    <span className={"ws-activity-gap"} />
                    {LINKS.map((link) => (
                        <Go key={link.to} to={link.to} title={link.label} className={"ws-activity-link"}>
                            <RuneIcon rune={link.rune} />
                        </Go>
                    ))}
                    <span className={"flex-1"} />
                    <button title={"Befehlspalette (Strg+K)"} onClick={() => setPalette(">")}>
                        <RuneIcon rune={"ᛜ"} />
                    </button>
                </nav>

                {/* primary sidebar */}
                {wide && layout.left && (
                    <>
                        <aside className={"ws-side"} style={{ width: layout.leftW }}>
                            {sidebar}
                        </aside>
                        <Splitter
                            axis={"x"}
                            value={layout.leftW}
                            set={(leftW) => patch({ leftW })}
                            min={180}
                            max={520}
                        />
                    </>
                )}

                {/* editor + panel */}
                <main className={"flex min-w-0 flex-1 flex-col"}>
                    <div className={"ws-tabs"} role={"tablist"}>
                        {tabs.map((tab) => {
                            const on = tab.href === props.current.href;
                            return (
                                <div
                                    key={tab.href}
                                    className={"ws-tab"}
                                    data-on={on ? "true" : undefined}
                                    role={"tab"}
                                    aria-selected={on}
                                >
                                    <button
                                        className={"flex min-w-0 items-center gap-2"}
                                        onClick={() => !on && go(tab.href)}
                                    >
                                        {tab.kind === "deck" ? (
                                            <Sigil seed={tab.seed} size={13} stroke={3} />
                                        ) : (
                                            <span className={"text-[var(--ws-gold)]"}>
                                                {tab.kind === "home" ? "ᛟ" : "ᛞ"}
                                            </span>
                                        )}
                                        <span className={"truncate"}>{tab.label}</span>
                                    </button>
                                    <button
                                        className={"ws-tab-x"}
                                        aria-label={`${tab.label} schließen`}
                                        onClick={() => {
                                            closeTab(tab.href);
                                            if (on) {
                                                const rest = tabs.filter((other) => other.href !== tab.href);
                                                go(rest.at(-1)?.href ?? "/home");
                                            }
                                        }}
                                    >
                                        ×
                                    </button>
                                </div>
                            );
                        })}
                        <span className={"flex-1"} />
                        {props.splittable && wide && (
                            <button
                                className={"ws-tool"}
                                title={"Editor teilen (Strg+\\)"}
                                onClick={() => patch((now) => ({ split: !now.split }))}
                            >
                                {layout.split ? "◫" : "▢"}
                            </button>
                        )}
                    </div>
                    <div className={"ws-crumbs"}>
                        {props.crumbs.map((crumb, i) => (
                            <span key={i}>
                                {i > 0 && <span className={"mx-1.5 text-[var(--ws-faint)]"}>›</span>}
                                {crumb}
                            </span>
                        ))}
                        <span className={"ml-auto hidden text-[var(--ws-faint)] sm:inline"}>
                            {runes(props.current.label).slice(0, 24)}
                        </span>
                    </div>
                    <div className={"ws-editor min-h-0 flex-1 overflow-auto"}>{props.editor}</div>
                    {wide && layout.bottom && (
                        <>
                            <Splitter
                                axis={"y"}
                                value={layout.bottomH}
                                set={(bottomH) => patch({ bottomH })}
                                min={90}
                                max={520}
                                invert
                            />
                            <section className={"ws-panel"} style={{ height: layout.bottomH }}>
                                {panel}
                            </section>
                        </>
                    )}
                </main>

                {/* secondary sidebar */}
                {wide && layout.right && (
                    <>
                        <Splitter
                            axis={"x"}
                            value={layout.rightW}
                            set={(rightW) => patch({ rightW })}
                            min={200}
                            max={560}
                            invert
                        />
                        <aside className={"ws-side"} style={{ width: layout.rightW }}>
                            {inspector}
                        </aside>
                    </>
                )}
            </div>

            {/* status bar */}
            <footer className={"ws-status"}>
                <span className={"ws-status-brand"}>ᛜ Werkstatt</span>
                {props.status}
                <span className={"flex-1"} />
                <button
                    onClick={() => toggle("left")}
                    title={"Seitenleiste (Strg+B)"}
                    data-on={(wide ? layout.left : drawer === "left") ? "true" : undefined}
                >
                    ◧
                </button>
                <button
                    onClick={() => toggle("bottom")}
                    title={"Panel (Strg+J)"}
                    data-on={(wide ? layout.bottom : drawer === "bottom") ? "true" : undefined}
                >
                    ⬓
                </button>
                <button
                    onClick={() => toggle("right")}
                    title={"Inspektor (Strg+Alt+B)"}
                    data-on={(wide ? layout.right : drawer === "right") ? "true" : undefined}
                >
                    ◨
                </button>
                <button onClick={() => setPalette(">")} className={"hidden sm:inline"}>
                    Strg+K
                </button>
            </footer>

            {/* phone drawers */}
            {!wide && drawer !== null && (
                <div className={"ws-drawer-back"} onPointerDown={() => setDrawer(null)}>
                    <div className={"ws-drawer"} data-side={drawer} onPointerDown={(event) => event.stopPropagation()}>
                        {drawer === "left" && sidebar}
                        {drawer === "right" && inspector}
                        {drawer === "bottom" && panel}
                    </div>
                </div>
            )}

            {palette !== null && (
                <Palette
                    commands={commands}
                    extra={props.paletteExtra}
                    initial={palette}
                    close={() => setPalette(null)}
                />
            )}
        </div>
    );
}
