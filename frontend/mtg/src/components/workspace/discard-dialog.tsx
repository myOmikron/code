import { ConfirmDialog } from "components";
import { useTranslation } from "react-i18next";
import { useTitleOf } from "src/components/workspace/use-tab-title";
import { useWorkspace, useWorkspaceState } from "src/context/workspace-context";

/**
 * Asks before Tabs with unsaved input close
 *
 * @returns the dialog
 */
export function DiscardDialog() {
    const [t] = useTranslation("workspace");
    const { store } = useWorkspace();
    const asking = useWorkspaceState((state) => state.asking);
    const titleOf = useTitleOf();
    const { tabs } = store.getState().arrangement;
    const names = (asking ?? []).flatMap((id) => (id in tabs ? [titleOf(tabs[id])] : []));
    return (
        <ConfirmDialog
            open={asking !== null}
            title={t("heading.unsaved-input")}
            description={t("description.unsaved-input", { names: names.join(", ") })}
            confirmLabel={t("button.discard")}
            cancelLabel={t("button.keep-input")}
            onConfirm={() => store.answer(true)}
            onClose={() => store.answer(false)}
        />
    );
}
