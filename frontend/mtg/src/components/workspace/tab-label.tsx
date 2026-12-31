import clsx from "clsx";
import { useTranslation } from "react-i18next";
import { useWorkspace, useWorkspaceState } from "src/context/workspace-context";
import { blockById } from "src/workspace/blocks";
import { useTabTitle } from "src/components/workspace/use-tab-title";

/** The properties for {@link TabLabel} */
export type TabLabelProps = {
    /** The Tab */
    id: string;
};

/**
 * What stands on the button of a Tab: its icon and its title, in italics for a preview
 *
 * @returns the label
 */
export function TabLabel({ id }: TabLabelProps) {
    const { store } = useWorkspace();
    const [t] = useTranslation("workspace");
    const tab = useWorkspaceState((state) => state.arrangement.tabs[id]);
    const active = useWorkspaceState((state) => state.arrangement.focused === id);
    const title = useTabTitle(tab);
    if (tab === undefined) return null;
    const Icon = blockById(tab.block)?.icon;
    return (
        <span
            data-tab-label={id}
            data-active={active || undefined}
            data-preview={tab.preview || undefined}
            title={tab.preview ? `${title} (${t("button.keep-tab")})` : title}
            onDoubleClick={(event) => {
                event.stopPropagation();
                store.keep(id);
            }}
            className={clsx("flex items-center gap-1.5 whitespace-nowrap", active && "text-(--color-accent)")}
        >
            {Icon !== undefined && <Icon className={"size-4 shrink-0"} />}
            <span className={clsx("max-w-48 truncate", tab.preview && "italic")}>{title}</span>
        </span>
    );
}
