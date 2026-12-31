import { Button, Field, Input, Label, Text, notify } from "components";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { DeckChangeResponse } from "src/api/generated";
import { CHECKPOINT_BYTES } from "src/components/deck-point-view";
import { useKeepTab } from "src/context/workspace-context";
import type { OwnerActions } from "src/workspace/deck/deck-store";

/** The properties for {@link CheckpointForm} */
export type CheckpointFormProps = {
    /** What only the deck's owner may do */
    own: OwnerActions;
    /** The Deck change that gets the name */
    change: DeckChangeResponse;
    /** The name as typed and not saved, `undefined` for the saved one */
    typed: string | undefined;
    /** Keeps a typed name, `null` once there is nothing to save */
    onType: (name: string | null) => void;
};

/**
 * Names a Deck change with a Deck checkpoint, renames it or takes the name off
 *
 * @returns the form
 */
export function CheckpointForm({ own, change, typed, onType }: CheckpointFormProps) {
    const [t] = useTranslation("deck");
    const keep = useKeepTab();
    const [busy, setBusy] = useState(false);
    const saved = change.checkpoint ?? "";
    const name = typed ?? saved;
    const trimmed = name.trim();
    const fits = new TextEncoder().encode(trimmed).length <= CHECKPOINT_BYTES;

    const write = async (work: () => Promise<boolean>, message: string) => {
        keep();
        setBusy(true);
        const written = await work();
        setBusy(false);
        if (!written) return;
        onType(null);
        notify.success(message);
    };

    return (
        <form
            className={"flex max-w-xl flex-col gap-3 pt-2"}
            onSubmit={(event) => {
                event.preventDefault();
                void write(() => own.setCheckpoint(change.uuid, trimmed), t("toast.history-checkpoint-saved"));
            }}
        >
            <Field>
                <Label>{t("label.history-checkpoint-name")}</Label>
                <Input
                    autoComplete={"off"}
                    value={name}
                    invalid={!fits}
                    onChange={({ target }) => onType(target.value === saved ? null : target.value)}
                />
            </Field>
            <Text className={"text-xs"}>{t("description.history-checkpoint")}</Text>
            <div className={"flex flex-wrap gap-2"}>
                <Button type={"submit"} color={"blue"} disabled={busy || trimmed === "" || !fits || trimmed === saved}>
                    {t("button.history-checkpoint-save")}
                </Button>
                {saved !== "" && (
                    <Button
                        type={"button"}
                        outline={true}
                        disabled={busy}
                        onClick={() =>
                            void write(() => own.removeCheckpoint(change.uuid), t("toast.history-checkpoint-removed"))
                        }
                    >
                        {t("button.history-checkpoint-remove")}
                    </Button>
                )}
            </div>
        </form>
    );
}
