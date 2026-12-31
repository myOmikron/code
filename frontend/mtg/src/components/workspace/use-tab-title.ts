import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import { useWorkspaceState } from "src/context/workspace-context";
import type { Tab } from "src/workspace/arrangement";
import { blockById } from "src/workspace/blocks";
import { titleOf } from "src/workspace/building-block";
import { subjectKey } from "src/workspace/subjects";

/** @returns gives the title of a Tab in the language of the page */
export function useTitleOf(): (tab: Tab) => string {
    const [tg] = useTranslation();
    const subjects = useWorkspaceState((state) => state.subjects);
    return useCallback(
        (tab) => {
            const block = blockById(tab.block);
            if (block === undefined) return "";
            const subject = tab.subject === null ? null : (subjects[subjectKey(tab.subject)]?.name ?? null);
            return titleOf(block, tab, subject, tg);
        },
        [tg, subjects],
    );
}

/**
 * The title of a Tab
 *
 * @param tab the Tab, `undefined` in the moment it closes
 *
 * @returns the title
 */
export function useTabTitle(tab: Tab | undefined): string {
    const title = useTitleOf();
    return tab === undefined ? "" : title(tab);
}
