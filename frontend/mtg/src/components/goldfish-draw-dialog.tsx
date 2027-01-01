import { Button, Dialog, DialogActions, DialogBody, DialogTitle, Field, Input, Label } from "components";
import { PrimaryButton } from "src/components/primary-button";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { TopLook } from "src/utils/goldfish";

/** What the count can be for: drawing that many, or turning that many top cards face up */
export type CountPurpose = "draw" | TopLook;

/** The counts offered without typing, per purpose, the first one filled in */
const PRESETS: Record<CountPurpose, Array<number>> = {
    draw: [2, 3, 4, 5, 6, 7],
    look: [2, 3, 4, 5, 6, 7],
    scry: [1, 2, 3, 4, 5],
    surveil: [1, 2, 3, 4, 5],
};

/** The dialog's words, per purpose */
const TEXTS = {
    draw: { heading: "heading.draw-many", confirm: "button.draw-count" },
    look: { heading: "heading.look-top", confirm: "button.look-count" },
    scry: { heading: "heading.scry", confirm: "button.scry-count" },
    surveil: { heading: "heading.surveil", confirm: "button.surveil-count" },
} as const;

/**
 * The properties for {@link GoldfishDrawDialog}
 */
export type GoldfishDrawDialogProps = {
    /** Whether the dialog is open */
    open: boolean;
    /** What the count is for */
    purpose?: CountPurpose;
    /** How many cards the library holds */
    available: number;
    /** Takes the chosen count */
    onChoose: (count: number) => void;
    /** Closes the dialog */
    onClose: () => void;
};

/**
 * Drawing several cards at once, or picking how many top cards to look at, scry or surveil.
 *
 * @returns the dialog
 */
export function GoldfishDrawDialog({ open, purpose = "draw", available, onChoose, onClose }: GoldfishDrawDialogProps) {
    const [t] = useTranslation("goldfish");
    const [tg] = useTranslation();
    const first = String(PRESETS[purpose][0]);
    const [count, setCount] = useState(first);
    const [wasOpen, setWasOpen] = useState(open);
    if (open !== wasOpen) {
        setWasOpen(open);
        if (open) setCount(first);
    }

    const amount = Math.max(0, Math.min(available, Math.floor(Number(count) || 0)));

    /**
     * Hands over the count and closes
     *
     * @param wanted how many
     */
    function submit(wanted: number) {
        if (wanted <= 0) return;
        onChoose(wanted);
        onClose();
    }

    return (
        <Dialog open={open} onClose={onClose} size={"xs"}>
            <DialogTitle>{t(TEXTS[purpose].heading)}</DialogTitle>
            <DialogBody>
                <div className={"flex flex-col gap-4"}>
                    <div className={"flex flex-wrap gap-2"}>
                        {PRESETS[purpose]
                            .filter((preset) => preset <= available)
                            .map((preset) => (
                                <Button key={preset} outline={true} onClick={() => submit(preset)}>
                                    {preset}
                                </Button>
                            ))}
                    </div>
                    <Field>
                        <Label>{t("label.draw-count", { available })}</Label>
                        <Input
                            type={"number"}
                            inputMode={"numeric"}
                            min={1}
                            max={available}
                            value={count}
                            autoFocus={true}
                            onFocus={(event) => event.target.select()}
                            onChange={(event) => setCount(event.target.value)}
                            onKeyDown={(event) => {
                                if (event.key === "Enter") {
                                    event.preventDefault();
                                    submit(amount);
                                }
                            }}
                        />
                    </Field>
                </div>
            </DialogBody>
            <DialogActions>
                <Button plain={true} onClick={onClose}>
                    {tg("button.cancel")}
                </Button>
                <PrimaryButton disabled={amount <= 0} onClick={() => submit(amount)}>
                    {t(TEXTS[purpose].confirm, { count: amount })}
                </PrimaryButton>
            </DialogActions>
        </Dialog>
    );
}
