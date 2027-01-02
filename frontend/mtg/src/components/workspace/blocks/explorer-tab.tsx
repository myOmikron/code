import { Input } from "components";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { useTranslation } from "react-i18next";
import { ExplorerProvider } from "src/components/workspace/explorer/explorer-context";
import type { Explorer, RowActions, SectionKeys } from "src/components/workspace/explorer/explorer-context";
import { TabScroll } from "src/components/workspace/tab-scroll";
import { usePageShortcuts, useShortcutHelpOpen } from "src/context/shortcut-help-context";
import { useTabShortcuts, useTabView, useWorkspace } from "src/context/workspace-context";
import { useFolderCollapse } from "src/utils/deck-folder-collapse";
import { createRowMark } from "src/workspace/explorer/row-mark";
import { nothingFound, searchFor } from "src/workspace/explorer/search";
import type { SectionHits } from "src/workspace/explorer/search";
import { sectionKey } from "src/workspace/explorer/section";
import { sectionAt, SECTIONS } from "src/workspace/explorer/sections";
import { ARRIVAL } from "src/workspace/workspace-store";
import type { Arrival } from "src/workspace/workspace-store";

/** How long a section stays at the top once everything is read, so that the last rows can take their place, in ms */
const SETTLE_DELAY = 300;

/**
 * Everything the reader has and what others share with them, in one list with a section per kind. The
 * sections share the search, the scroll position, the folding and the marked row, and read their own
 * data.
 *
 * @returns the view
 */
export function ExplorerTab() {
    const [t] = useTranslation("workspace-explorer");
    const { account } = useWorkspace();
    const helpOpen = useShortcutHelpOpen();
    const { collapsed, toggle, reveal } = useFolderCollapse(account.uuid);
    const [query, setQuery] = useTabView("query", "");
    const [arrival, setArrival] = useTabView<Arrival | null>(ARRIVAL, null);
    const [hits, setHits] = useState<SectionHits>({});
    const [mark] = useState(createRowMark);
    const keys = useRef(new Map<string, SectionKeys>());
    const list = useRef<HTMLDivElement>(null);

    const search = useMemo(() => searchFor(query), [query]);
    const report = useCallback((section: string, count: number | null) => {
        setHits((before) => ({ ...before, [section]: count }));
        return () => setHits(({ [section]: _, ...others }) => others);
    }, []);
    const connect = useCallback((section: string, next: SectionKeys) => void keys.current.set(section, next), []);
    const explorer = useMemo(
        (): Explorer => ({
            search,
            isOpen: (key) => search.active || !collapsed(key),
            toggle: (key) => {
                if (!search.active) toggle(key);
            },
            reveal,
            mark,
            report,
            connect,
        }),
        [search, collapsed, toggle, reveal, mark, report, connect],
    );

    const goal = useMemo(() => {
        const section = arrival === null ? undefined : sectionAt(arrival.path);
        return section === undefined ? null : { section, selector: `[data-section="${section.id}"]` };
    }, [arrival]);
    useEffect(() => {
        if (goal === null) return;
        setQuery("");
        reveal([sectionKey(goal.section.id)]);
    }, [goal, setQuery, reveal]);
    const settled = SECTIONS.every(({ id }) => hits[id] !== undefined);
    useEffect(() => {
        if (arrival === null || !settled) return;
        const timer = setTimeout(() => setArrival(null), SETTLE_DELAY);
        return () => clearTimeout(timer);
    }, [arrival, settled, setArrival]);

    const act = (pick: (on: RowActions, section: SectionKeys) => (() => void) | undefined) => {
        const marked = mark.get();
        const rows = [...(list.current?.querySelectorAll<HTMLElement>("[data-row]") ?? [])];
        if (marked === null || !rows.some(({ dataset }) => dataset.row === marked.row)) return;
        if ([...keys.current.values()].some(({ busy }) => busy)) return;
        const section = keys.current.get(marked.section);
        if (section === undefined) return;
        const heading = sectionKey(marked.section);
        const actions =
            marked.row === heading ? { open: () => explorer.toggle(heading) } : section.actionsOf(marked.row);
        pick(actions, section)?.();
    };
    const openMarked = () => act(({ open }) => open);
    useTabShortcuts(
        {
            a: () => act((_, { create }) => create),
            enter: openMarked,
            e: () => act(({ edit }) => edit),
            s: () => act(({ share }) => share),
            delete: () => act(({ remove }) => remove),
        },
        !helpOpen,
    );
    usePageShortcuts([
        { keys: "A", description: t("button.create-here") },
        { keys: "Enter", description: t("button.open-row") },
        { keys: "E", description: t("button.edit-row") },
        { keys: "S", description: t("button.share-row") },
        { keys: "Entf", description: t("button.delete-row") },
    ]);

    const openElsewhere = (event: KeyboardEvent) => {
        const marked = mark.get();
        if (event.key !== "Enter" || marked === null || !(event.target instanceof Element)) return;
        const focused = event.target.closest<HTMLElement>("[data-row]");
        if (focused === null || focused.dataset.row === marked.row) return;
        event.preventDefault();
        event.stopPropagation();
        openMarked();
    };

    return (
        <div className={"flex h-full flex-col"}>
            <div className={"shrink-0 p-2"}>
                <Input
                    type={"search"}
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    aria-label={t("label.search")}
                    placeholder={t("label.search")}
                />
            </div>
            <TabScroll className={"flex-1"} goal={goal} onGoalLeft={() => setArrival(null)}>
                <div ref={list} onKeyDownCapture={openElsewhere}>
                    <ExplorerProvider value={explorer}>
                        {SECTIONS.map(({ id, component: Section }) => (
                            <Suspense key={id}>
                                <Section />
                            </Suspense>
                        ))}
                    </ExplorerProvider>
                    {nothingFound(
                        search,
                        SECTIONS.map(({ id }) => id),
                        hits,
                    ) && (
                        <p role={"status"} className={"px-4 py-2 text-sm text-zinc-500 dark:text-zinc-400"}>
                            {t("label.nothing-found")}
                        </p>
                    )}
                </div>
            </TabScroll>
        </div>
    );
}
