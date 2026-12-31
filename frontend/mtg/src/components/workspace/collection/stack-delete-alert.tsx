import { Alert, AlertActions, AlertDescription, AlertTitle, Button } from "components";
import { useTranslation } from "react-i18next";
import type { ListedEntryResponse } from "src/api/generated";

/** The properties for {@link StackDeleteAlert} */
export type StackDeleteAlertProps = {
    /** The stack in question, `null` for none */
    entry: ListedEntryResponse | null;
    /** Deletes it */
    onDelete: (entry: ListedEntryResponse) => void;
    /** Closes the question */
    onClose: () => void;
};

/**
 * Asks before a stack is deleted
 *
 * @returns the question
 */
export function StackDeleteAlert({ entry, onDelete, onClose }: StackDeleteAlertProps) {
    const [t] = useTranslation("collection");
    const [tg] = useTranslation();
    return (
        <Alert open={entry !== null} onClose={onClose}>
            <AlertTitle>{t("heading.delete-entry")}</AlertTitle>
            <AlertDescription>
                {t("description.delete-entry", { name: entry?.card?.name ?? t("label.unknown-printing") })}
            </AlertDescription>
            <AlertActions>
                <Button plain={true} onClick={onClose}>
                    {tg("button.cancel")}
                </Button>
                <Button
                    color={"red"}
                    onClick={() => {
                        if (entry !== null) onDelete(entry);
                        onClose();
                    }}
                >
                    {t("button.delete-entry")}
                </Button>
            </AlertActions>
        </Alert>
    );
}
