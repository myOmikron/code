// PROTOTYPE for #770, throwaway. Question: which docking library carries the mtg Workspace?
import { createRootRoute, createRoute, createRouter, RouterProvider } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import ReactDOM from "react-dom/client";
import { Checklist } from "./checklist";
import type { Docking, TabSpec } from "./docking";
import { DockviewDock } from "./dockview-dock";
import { FlexLayoutDock } from "./flexlayout-dock";
import { log } from "./log";
import "./style.css";
import { dropRouters, onTabNavigation, tabHref, tabRouter, TabRoutes } from "./tab-routes";

const library = location.pathname.startsWith("/dockview") ? "dockview" : "flexlayout";
const base = `/${library}`;
const SAVED = `PROTOTYPE-770-wipe-me-${library}`;

declare module "@tanstack/react-router" {
    interface HistoryState {
        /** The Tab a history entry belongs to */
        tab?: string;
    }
}

// The page's own router knows one route; which Tab stands for the URL is decided in useUrlSync
const outerRoot = createRootRoute();
const outerRouter = createRouter({
    basepath: base,
    routeTree: outerRoot.addChildren([
        createRoute({ getParentRoute: () => outerRoot, path: "$", component: Workspace }),
        createRoute({ getParentRoute: () => outerRoot, path: "/", component: Workspace }),
    ]),
});

function nameOf(href: string) {
    const [, area, name, view] = href.split("?")[0].split("/");
    return area === "decks" ? `${name}: ${view}` : name;
}

// Asks the arrangement and not the routers: a Tab never shown so far has no router yet
function findTabAt(dock: Docking, href: string) {
    const pathname = (at: string | undefined) => at?.split("?")[0];
    return dock.tabs().find((tab) => pathname(tabHref(tab.id) ?? tab.href) === pathname(href))?.id;
}

/**
 * Keeps the address bar on the active Tab
 *
 * Navigating inside the active Tab adds or replaces a history entry, as on a page. Switching Tabs
 * replaces the entry. Every entry names its Tab, so going back returns to that Tab and that place,
 * and opens the Tab again if it was closed.
 */
function useUrlSync() {
    const docking = useRef<Docking>(undefined);
    const active = useRef<string>(undefined);
    const [shown, setShown] = useState("");

    useEffect(() => {
        const { history } = outerRouter;
        const show = () => setShown(`${history.location.href} (${history.location.state.tab ?? "no tab"})`);
        const stopTabs = onTabNavigation((id, href, replace) => {
            if (id !== active.current || base + href === history.location.href) return;
            history[replace ? "replace" : "push"](base + href, { tab: id });
        });
        const stopUrl = history.subscribe(({ action }) => {
            show();
            if (action.type === "PUSH" || action.type === "REPLACE") return;
            goTo(history.location.href.slice(base.length), history.location.state.tab);
        });
        return () => {
            stopTabs();
            stopUrl();
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    function goTo(href: string, tab: string | undefined) {
        const dock = docking.current;
        if (!dock) return;
        if (href.length < 2) return writeUrl();
        const id = tab ?? findTabAt(dock, href) ?? `tab-${Date.now()}`;
        const known = dock.tabs().some((open) => open.id === id);
        log(`url -> ${known ? "focus" : "open"} ${id} at ${href}`);
        // First the Tab is taken there, so that focusing it leaves the URL as it is
        if (tabHref(id) !== href) tabRouter(id, href).history.replace(href);
        if (known) dock.activate(id);
        else dock.open({ id, name: nameOf(href), href });
    }

    function onActive(id: string) {
        if (active.current === id) return;
        active.current = id;
        log(`active ${id}`);
        writeUrl();
    }

    /** Puts the active Tab's place into the current history entry */
    function writeUrl() {
        const id = active.current;
        // The first Tab is announced before it has rendered, and with that before it has a router
        const href = id && (tabHref(id) ?? docking.current?.tabs().find((tab) => tab.id === id)?.href);
        const { history } = outerRouter;
        if (href && (base + href !== history.location.href || history.location.state.tab !== id))
            history.replace(base + href, { tab: id });
    }

    return { docking, active, shown, goTo, onActive };
}

const DECKS = ["atraxa", "krenko", "talrand", "yuriko", "meren"];

function Workspace() {
    const { docking, active, shown, goTo, onActive } = useUrlSync();
    const [history, setHistory] = useState({ undo: false, redo: false });
    const [checklist, setChecklist] = useState(false);
    const [entry] = useState(() => location.pathname.slice(base.length) + location.search);

    const open = (deck: string, preview: boolean) => {
        const href = `/decks/${deck}/cards`;
        const known = docking.current && findTabAt(docking.current, href);
        if (known) {
            docking.current!.activate(known);
            if (!preview) docking.current!.keep(known);
        } else {
            const id = `${deck}-${Date.now()}`;
            tabRouter(id, href);
            docking.current?.open({ id, name: `${deck}: cards`, href, preview });
        }
    };

    const renderTab = (spec: TabSpec) =>
        spec.href ? (
            <TabRoutes id={spec.id} href={spec.href} />
        ) : (
            <ul className={"p-2 text-sm"}>
                <li className={"text-xs opacity-70"}>One tap opens a preview, a double tap keeps it</li>
                {DECKS.map((deck) => (
                    <li key={deck}>
                        <button
                            className={"w-full py-2 text-left"}
                            onClick={() => open(deck, true)}
                            onDoubleClick={() => open(deck, false)}
                        >
                            {deck}
                        </button>
                    </li>
                ))}
            </ul>
        );

    const onReady = useCallback((dock: Docking) => {
        docking.current = dock;
        // For the measurements in evidence.mjs
        Object.assign(window, { dock });
        // A link that was opened wins over the arrangement
        setTimeout(() => goTo(entry, undefined));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);
    const onHistory = useCallback((undo: boolean, redo: boolean) => setHistory({ undo, redo }), []);

    const actions: [string, () => void, boolean?][] = [
        ["Undo", () => docking.current?.undo(), !history.undo],
        ["Redo", () => docking.current?.redo(), !history.redo],
        ["Save", () => localStorage.setItem(SAVED, docking.current!.save())],
        [
            "Load",
            () => {
                const json = localStorage.getItem(SAVED);
                if (!json) return;
                dropRouters();
                active.current = undefined;
                docking.current?.load(json);
            },
        ],
        ["Checklist", () => setChecklist(!checklist)],
    ];
    const Dock = library === "dockview" ? DockviewDock : FlexLayoutDock;
    return (
        <div className={"flex h-dvh flex-col bg-white text-zinc-900 dark:bg-zinc-900 dark:text-zinc-100"}>
            <header
                className={
                    "flex flex-wrap items-center gap-2 border-b border-zinc-300 p-1 text-sm dark:border-zinc-700"
                }
            >
                {actions.map(([label, run, disabled]) => (
                    <button
                        key={label}
                        disabled={disabled}
                        onClick={run}
                        className={"rounded bg-zinc-200 px-2 py-1 disabled:opacity-40 dark:bg-zinc-700"}
                    >
                        {label}
                    </button>
                ))}
                <span className={"min-w-0 flex-1 truncate font-mono text-xs"} data-url>
                    {shown}
                </span>
                <b>{library}</b>
                <a className={"underline"} href={library === "dockview" ? "/flexlayout/" : "/dockview/"}>
                    switch
                </a>
            </header>
            <main className={"relative min-h-0 flex-1 overflow-hidden"}>
                <Dock onReady={onReady} onActive={onActive} onHistory={onHistory} renderTab={renderTab} />
                <div className={checklist ? "" : "hidden"}>
                    <Checklist library={library} />
                </div>
            </main>
        </div>
    );
}

if (!location.pathname.startsWith(base)) location.replace("/flexlayout/");
else
    ReactDOM.createRoot(document.getElementById("root")!).render(
        // No StrictMode: its second mount in development would read as a Tab losing its state
        <RouterProvider router={outerRouter} />,
    );
