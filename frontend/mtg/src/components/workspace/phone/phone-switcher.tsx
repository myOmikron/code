import { ArrowUturnLeftIcon, EllipsisVerticalIcon, PlusIcon, XMarkIcon } from "@heroicons/react/20/solid";
import clsx from "clsx";
import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { useTabTitle } from "src/components/workspace/use-tab-title";
import { useWorkspace, useWorkspaceState } from "src/context/workspace-context";
import type { Tab } from "src/workspace/arrangement";
import { groupsOf } from "src/workspace/arrangement";
import { blockById } from "src/workspace/blocks";

const BUTTON =
    "flex size-10 items-center justify-center rounded-(--radius-control) text-zinc-600 focus-visible:outline-2 focus-visible:outline-(--color-brand-500) disabled:opacity-40 dark:text-zinc-300";

/** The properties for {@link PhoneSwitcher} */
export type PhoneSwitcherProps = {
    /** Opens the menu of a Tab */
    onMenu: (id: string) => void;
    /** Closes the switcher */
    onClose: () => void;
};

/**
 * The open Tabs as tiles, like the switcher of a phone's browser: to look at one, to close it, and
 * to open another
 *
 * @returns the switcher, over the Tabs and above the bar
 */
export function PhoneSwitcher({ onMenu, onClose }: PhoneSwitcherProps) {
    const [t] = useTranslation("workspace");
    const [tg] = useTranslation();
    const { store } = useWorkspace();
    const arrangement = useWorkspaceState((state) => state.arrangement);
    const canUndo = useWorkspaceState((state) => state.canUndo);
    const root = useRef<HTMLElement>(null);
    const inFull = groupsOf(arrangement).flatMap((group) => group.tabs);
    const inSheet = arrangement.edges.bottom.tabs;

    useEffect(() => {
        const before = document.activeElement;
        root.current?.focus();
        return () => {
            if (before instanceof HTMLElement && before.isConnected) before.focus({ preventScroll: true });
        };
    }, []);

    const tiles = (ids: Array<string>) => (
        <ul className={"grid grid-cols-2 gap-2 sm:grid-cols-4"}>
            {ids.map((id) => (
                <SwitcherTile
                    key={id}
                    tab={arrangement.tabs[id]}
                    active={arrangement.focused === id}
                    onOpen={() => {
                        onClose();
                        store.focus(id, true);
                    }}
                    onMenu={() => onMenu(id)}
                    onClose={() => store.close([id])}
                />
            ))}
        </ul>
    );

    return (
        <section
            ref={root}
            tabIndex={-1}
            data-switcher
            aria-label={t("heading.switcher")}
            onKeyDown={(event) => {
                if (event.key === "Escape") onClose();
            }}
            className={"absolute inset-0 z-20 flex flex-col bg-(--surface-page) outline-none"}
        >
            <header className={"flex h-12 shrink-0 items-center gap-1 px-3"}>
                <h2 className={"min-w-0 flex-1 truncate text-base font-semibold"}>{t("heading.switcher")}</h2>
                <button
                    type={"button"}
                    aria-label={t("button.undo-layout")}
                    title={t("button.undo-layout")}
                    disabled={!canUndo}
                    onClick={() => store.undo()}
                    className={BUTTON}
                >
                    <ArrowUturnLeftIcon className={"size-5"} />
                </button>
                <button
                    type={"button"}
                    aria-label={t("button.add-tab")}
                    title={t("button.add-tab")}
                    aria-haspopup={"dialog"}
                    onClick={() => store.setOverlay("add")}
                    className={BUTTON}
                >
                    <PlusIcon className={"size-5"} />
                </button>
                <button
                    type={"button"}
                    aria-label={tg("button.close")}
                    title={tg("button.close")}
                    onClick={onClose}
                    className={BUTTON}
                >
                    <XMarkIcon className={"size-5"} />
                </button>
            </header>
            <div className={"min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pb-4"}>
                {tiles(inFull)}
                {inSheet.length > 0 && (
                    <>
                        <h3 className={"pt-5 pb-2 text-xs font-medium text-zinc-600 dark:text-zinc-400"}>
                            {t("heading.in-sheet")}
                        </h3>
                        {tiles(inSheet)}
                    </>
                )}
                {inFull.length + inSheet.length === 0 && (
                    <p className={"py-10 text-center text-sm text-zinc-600 dark:text-zinc-400"}>
                        {t("heading.no-tabs")}
                    </p>
                )}
            </div>
        </section>
    );
}

/** The properties for {@link SwitcherTile} */
type SwitcherTileProps = {
    /** The Tab */
    tab: Tab;
    /** Whether it is the active one */
    active: boolean;
    /** Shows it */
    onOpen: () => void;
    /** Opens its menu */
    onMenu: () => void;
    /** Closes it */
    onClose: () => void;
};

/**
 * One Tab of the switcher
 *
 * @returns its tile
 */
function SwitcherTile({ tab, active, onOpen, onMenu, onClose }: SwitcherTileProps) {
    const [t] = useTranslation("workspace");
    const title = useTabTitle(tab);
    const Icon = blockById(tab.block)?.icon;
    return (
        <li
            data-tile={tab.id}
            className={clsx(
                "relative flex h-28 flex-col rounded-xl bg-(--surface-card) ring-1 landscape:h-24",
                active ? "ring-2 ring-(--color-brand-500)" : "ring-zinc-950/10 dark:ring-white/10",
            )}
        >
            <button
                type={"button"}
                aria-current={active ? "true" : undefined}
                onClick={onOpen}
                className={
                    "flex min-h-0 flex-1 flex-col items-start justify-end gap-1 rounded-xl p-3 text-left focus-visible:outline-2 focus-visible:outline-(--color-brand-500)"
                }
            >
                {Icon !== undefined && (
                    <Icon className={"absolute top-3 left-3 size-5 text-zinc-500 dark:text-zinc-400"} />
                )}
                <span className={clsx("line-clamp-2 text-sm/5 font-medium break-words", tab.preview && "italic")}>
                    {title}
                </span>
            </button>
            <span className={"absolute top-0 right-0 flex"}>
                <button
                    type={"button"}
                    aria-label={t("accessibility.menu-of-tab", { name: title })}
                    aria-haspopup={"menu"}
                    onClick={onMenu}
                    className={BUTTON}
                >
                    <EllipsisVerticalIcon className={"size-5"} />
                </button>
                <button
                    type={"button"}
                    aria-label={t("accessibility.close-named-tab", { name: title })}
                    onClick={onClose}
                    className={BUTTON}
                >
                    <XMarkIcon className={"size-5"} />
                </button>
            </span>
        </li>
    );
}
