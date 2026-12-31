import clsx from "clsx";
import { useTabTitle } from "src/components/workspace/use-tab-title";
import { useWorkspaceState } from "src/context/workspace-context";
import { blockById } from "src/workspace/blocks";

/** The properties for {@link TabTitle} */
export type TabTitleProps = {
    /** The Tab */
    id: string;
};

/**
 * The icon and the title of a Tab in one line, in italics for a preview
 *
 * @returns the title
 */
export function TabTitle({ id }: TabTitleProps) {
    const tab = useWorkspaceState((state) => state.arrangement.tabs[id]);
    const title = useTabTitle(tab);
    if (tab === undefined) return null;
    const Icon = blockById(tab.block)?.icon;
    return (
        <span data-tab-label={id} data-preview={tab.preview || undefined} className={"flex items-center gap-2"}>
            {Icon !== undefined && <Icon className={"size-4 shrink-0 text-zinc-500 dark:text-zinc-400"} />}
            <span className={clsx("min-w-0 truncate", tab.preview && "italic")}>{title}</span>
        </span>
    );
}
