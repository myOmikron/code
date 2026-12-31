import { notify } from "components";
import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import type { AddOutcome, EditActions } from "src/workspace/deck/deck-store";

/** The properties for {@link ToastWithAction} */
export type ToastWithActionProps = {
    /** What happened */
    message: string;
    /** What the button says */
    action: string;
    /** Called once the button was pressed */
    onAction: () => void;
};

/**
 * What a toast says, with a button that takes it back
 *
 * @returns the content of the toast
 */
export function ToastWithAction({ message, action, onAction }: ToastWithActionProps) {
    return (
        <span className={"flex flex-wrap items-center gap-3"}>
            {message}
            <button
                type={"button"}
                className={"font-semibold underline underline-offset-2"}
                onClick={() => {
                    notify.dismiss();
                    onAction();
                }}
            >
                {action}
            </button>
        </span>
    );
}

/** An added card that went into the command zone */
type Led = Extract<AddOutcome, { kind: "led" }>;

/** @returns tells that a card was made a commander, with the way into the main deck */
export function useLedToast(): (edit: EditActions, name: string, led: Led) => void {
    const [t] = useTranslation("deck");
    const [tg] = useTranslation();
    return useCallback(
        (edit, name, { joins, partner, entries }) => {
            notify.success(
                <ToastWithAction
                    message={
                        joins !== null
                            ? tg("toast.joins-commander", { name, commander: joins })
                            : partner !== null
                              ? tg("toast.made-commanders", { first: name, second: partner })
                              : tg("toast.made-commander", { name })
                    }
                    action={t("button.into-main-deck")}
                    onAction={() => {
                        for (const entry of entries) void edit.moveTo(entry, "Main");
                    }}
                />,
            );
        },
        [t, tg],
    );
}
