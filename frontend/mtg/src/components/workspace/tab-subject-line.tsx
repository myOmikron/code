import { RectangleStackIcon, Square3Stack3DIcon } from "@heroicons/react/20/solid";
import type { ReactNode } from "react";
import { useTabSubject, useWorkspaceState } from "src/context/workspace-context";
import { subjectKey } from "src/workspace/subjects";

/** @returns the name of the deck or collection the Tab around the component shows, `null` while there is none */
export function useTabSubjectName(): string | null {
    const subject = useTabSubject();
    return useWorkspaceState((state) =>
        subject === null ? null : (state.subjects[subjectKey(subject)]?.name ?? null),
    );
}

/** The properties for {@link TabSubjectLine} */
export type TabSubjectLineProps = {
    /** What stands at the end of the line */
    children?: ReactNode;
};

/**
 * Names the deck or collection a Tab shows, which a following Tab's title does not
 *
 * @returns the line, nothing while there is no deck or collection
 */
export function TabSubjectLine({ children }: TabSubjectLineProps) {
    const kind = useTabSubject()?.kind;
    const name = useTabSubjectName();
    if (name === null) return null;
    const Icon = kind === "collection" ? Square3Stack3DIcon : RectangleStackIcon;
    return (
        <div
            data-tab-subject={true}
            className={
                "flex shrink-0 items-center gap-2 border-b border-zinc-950/5 px-4 py-2 text-xs font-medium text-zinc-500 dark:border-white/10 dark:text-zinc-400"
            }
        >
            <Icon className={"size-4 shrink-0"} />
            <p className={"min-w-0 flex-1 truncate"}>{name}</p>
            {children}
        </div>
    );
}
