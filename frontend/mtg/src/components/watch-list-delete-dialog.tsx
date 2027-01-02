import { Alert, AlertActions, AlertDescription, AlertTitle, Button, notify } from "components";
import { useTranslation } from "react-i18next";
import { Api } from "src/api/api";
import type { WatchListResponse } from "src/api/generated";

/** The properties for {@link WatchListDeleteDialog} */
export type WatchListDeleteDialogProps = {
    /** The list to ask about, `null` while nothing is asked */
    list: Pick<WatchListResponse, "uuid" | "name"> | null;
    /** Called when the dialog should close, before the list is deleted */
    onClose: () => void;
    /** Called once the list is gone */
    onDeleted: () => unknown;
};

/**
 * Asks before a Watch list is deleted with everything on it
 *
 * @returns the dialog
 */
export function WatchListDeleteDialog({ list, onClose, onDeleted }: WatchListDeleteDialogProps) {
    const [t] = useTranslation("watch-list");
    const [tg] = useTranslation();

    const remove = async (uuid: string) => {
        onClose();
        await Api.watchLists.delete(uuid);
        notify.success(t("toast.list-deleted"));
        await onDeleted();
    };

    return (
        <Alert open={list !== null} onClose={onClose}>
            <AlertTitle>{list?.name}</AlertTitle>
            <AlertDescription>{t("description.delete-list")}</AlertDescription>
            <AlertActions>
                <Button plain={true} onClick={onClose}>
                    {tg("button.cancel")}
                </Button>
                <Button
                    color={"red"}
                    onClick={() => {
                        if (list !== null) void remove(list.uuid);
                    }}
                >
                    {tg("button.delete-watch-list")}
                </Button>
            </AlertActions>
        </Alert>
    );
}
