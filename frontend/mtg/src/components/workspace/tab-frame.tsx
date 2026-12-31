import { Suspense, useMemo } from "react";
import { TabLoading } from "src/components/workspace/tab-loading";
import { ShortcutHelpProvider, useShortcutHelpOpen, useShowShortcutHelp } from "src/context/shortcut-help-context";
import { TabIdProvider, useWorkspace, useWorkspaceState } from "src/context/workspace-context";
import { blockById } from "src/workspace/blocks";

/** The properties for {@link TabFrame} */
export type TabFrameProps = {
    /** The Tab */
    id: string;
};

/**
 * What surrounds the view of every Tab: it is a container the view sizes itself by, it makes the
 * Tab the active one when the user works in it, and it lists the Tab's shortcuts for the help.
 *
 * @returns the view of the Tab
 */
export function TabFrame({ id }: TabFrameProps) {
    const { store, listShortcuts } = useWorkspace();
    const block = useWorkspaceState((state) => state.arrangement.tabs[id]?.block);
    const open = useShortcutHelpOpen();
    const show = useShowShortcutHelp();
    const help = useMemo(
        () => ({ open, show, register: (rows: Parameters<typeof listShortcuts>[1]) => listShortcuts(id, rows) }),
        [open, show, listShortcuts, id],
    );

    const View = block === undefined ? undefined : blockById(block)?.component;
    if (View === undefined) return null;
    return (
        <div
            data-tab={id}
            data-block={block}
            className={"@container h-full overflow-hidden bg-(--surface-card)"}
            onPointerDownCapture={() => store.focus(id)}
            onFocusCapture={() => store.focus(id)}
        >
            <TabIdProvider value={id}>
                <ShortcutHelpProvider value={help}>
                    <Suspense fallback={<TabLoading />}>
                        <View />
                    </Suspense>
                </ShortcutHelpProvider>
            </TabIdProvider>
        </div>
    );
}
