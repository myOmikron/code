import { Button, Dialog, DialogActions, DialogBody, DialogDescription, DialogTitle } from "components";
import { useTranslation } from "react-i18next";
import { DeckTagsManager } from "src/components/deck-tags-manager";
import type { DeckTagsManagerProps } from "src/components/deck-tags-manager";

/**
 * The properties for {@link DeckTagsDialog}
 */
export type DeckTagsDialogProps = Pick<
    DeckTagsManagerProps,
    "tags" | "onCreate" | "onUpdate" | "onDelete" | "scope" | "onEditing"
> & {
    /** Whether the dialog is on screen */
    open: boolean;
    /** Called when the dialog should close */
    onClose: () => void;
};

/**
 * The tag manager in a dialog, see {@link DeckTagsManager}
 *
 * @returns the dialog
 */
export function DeckTagsDialog({ open, onClose, ...manager }: DeckTagsDialogProps) {
    const [t] = useTranslation("deck");
    const [tg] = useTranslation();

    return (
        <Dialog open={open} onClose={onClose} size={"lg"}>
            <DialogTitle>{t("heading.tags")}</DialogTitle>
            <DialogDescription>{t("description.tags")}</DialogDescription>
            <DialogBody>
                <DeckTagsManager {...manager} />
            </DialogBody>
            <DialogActions>
                <Button plain onClick={onClose}>
                    {tg("button.close")}
                </Button>
            </DialogActions>
        </Dialog>
    );
}
