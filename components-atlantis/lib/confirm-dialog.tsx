import React from "react";
import { Button } from "./button.tsx";
import { Dialog, DialogActions, DialogBody, DialogDescription, DialogTitle, type DialogProps } from "./dialog.tsx";

/**
 * The properties for {@link ConfirmDialog}
 */
export type ConfirmDialogProps = {
    /** Whether the dialog is shown */
    open: boolean;
    /** Called when the dialog is dismissed: cancel, escape, a click outside, a swipe down */
    onClose: () => void;
    /** Called by the confirm button, while a returned promise is pending the button shows the gate ring */
    onConfirm: () => void | Promise<unknown>;
    /** The question */
    title: React.ReactNode;
    /** What happens when it is confirmed */
    description?: React.ReactNode;
    /** The confirm button's label, the action itself ("Delete") */
    confirmLabel: React.ReactNode;
    /** The cancel button's label */
    cancelLabel: React.ReactNode;
    /** `danger` for an action that destroys or ends something (the default), `primary` otherwise */
    variant?: "danger" | "primary";
    /** The panel's maximum width, `md` by default */
    size?: DialogProps["size"];
    /** More content between the description and the buttons */
    children?: React.ReactNode;
};

/**
 * Asks before an action is carried out, by default one that destroys something
 *
 * While the confirmation runs, the dialog cannot be dismissed.
 */
export function ConfirmDialog(props: ConfirmDialogProps) {
    const { open, onClose, onConfirm, variant = "danger", size = "md" } = props;
    const [loading, setLoading] = React.useState(false);

    /** Runs {@link ConfirmDialogProps.onConfirm} and shows the ring until it is done */
    const confirm = async () => {
        setLoading(true);
        try {
            await onConfirm();
        } finally {
            setLoading(false);
        }
    };

    return (
        <Dialog open={open} onClose={loading ? () => undefined : onClose} size={size}>
            <DialogTitle>{props.title}</DialogTitle>
            {props.description && <DialogDescription>{props.description}</DialogDescription>}
            {props.children && <DialogBody>{props.children}</DialogBody>}
            <DialogActions>
                <Button variant={"plain"} onClick={onClose} disabled={loading}>
                    {props.cancelLabel}
                </Button>
                <Button variant={variant} loading={loading} onClick={confirm}>
                    {props.confirmLabel}
                </Button>
            </DialogActions>
        </Dialog>
    );
}
