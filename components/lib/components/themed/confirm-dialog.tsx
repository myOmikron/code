import { useTranslation } from "react-i18next";
import { ConfirmDialog as CatalystConfirmDialog, type ConfirmDialogProps } from "../base/confirm-dialog.tsx";
import { ConfirmDialog as ConsoleConfirmDialog } from "../atlantis/confirm-dialog.tsx";
import { themed } from "../../theme/themed.tsx";
import { consoleDialogSize } from "./dialog.tsx";

export type { ConfirmDialogProps };

/**
 * The Atlantis look of {@link ConfirmDialog}: `red` confirms with the `danger` button, every other
 * colour with the filled teal one; the cancel button is plain
 *
 * @param props the Catalyst properties
 * @returns the console confirm dialog
 */
function AtlantisConfirmDialog(props: ConfirmDialogProps) {
    const { confirmColor = "red", size, confirmLabel, cancelLabel, ...other } = props;
    const [tg] = useTranslation();
    return (
        <ConsoleConfirmDialog
            {...other}
            variant={confirmColor === "red" ? "danger" : "primary"}
            size={consoleDialogSize(size)}
            confirmLabel={confirmLabel ?? tg("button.confirm", { defaultValue: "Confirm" })}
            cancelLabel={cancelLabel ?? tg("button.cancel", { defaultValue: "Cancel" })}
        />
    );
}

/**
 * Asks before an action is carried out, by default one that destroys something; the confirm
 * button shows its loading state while a returned promise is pending
 *
 * @example
 * ```tsx
 * <ConfirmDialog open={open} onClose={close} onConfirm={remove} title="Delete item?" />
 * ```
 */
export const ConfirmDialog = themed<ConfirmDialogProps>("ConfirmDialog", {
    catalyst: CatalystConfirmDialog,
    atlantis: AtlantisConfirmDialog,
});
