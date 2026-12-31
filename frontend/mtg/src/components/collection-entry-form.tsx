import {
    Button,
    Description,
    Field,
    Input,
    Label,
    Listbox,
    ListboxLabel,
    ListboxOption,
    Switch,
    SwitchField,
    Text,
    notify,
} from "components";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Api } from "src/api/api";
import type { CardFinish, CollectionEntryResponse, PrintingLanguageResponse } from "src/api/generated";
import { CONDITION_ORDER, FINISH_ORDER, conditionLabel, finishLabel } from "src/components/card-attribute-badge";
import { languageName } from "src/utils/languages";
import type { Printing } from "src/utils/scryfall";
import type { EntryEdit } from "src/utils/use-entry-mutations";

/** Scryfall's spelling of a finish, per the enum the backend stores */
const FINISH_ON_SCRYFALL: Record<CardFinish, string> = {
    Nonfoil: "nonfoil",
    Foil: "foil",
    Etched: "etched",
};

/** The properties for {@link CollectionEntryForm} */
export type CollectionEntryFormProps = {
    /** The stack */
    entry: CollectionEntryResponse;
    /** The card the stack holds, as far as it has been resolved */
    printing: Printing | null;
    /** Another stack of the same shape, `null` where there is none to combine with */
    twin: CollectionEntryResponse | null;
    /** Records an edit, which shows at once */
    onEdit: (edit: EntryEdit) => void;
    /** Whether the number of copies is changed elsewhere */
    hidesQuantity?: boolean;
    /** Moves copies out of the stack into a new one */
    onSplit: (quantity: number) => Promise<void>;
    /** Folds the stack together with its twin */
    onMerge: (twin: CollectionEntryResponse) => Promise<void>;
};

/**
 * What is recorded about one stack: how many, in what shape, what it cost and when it arrived.
 *
 * Condition, finish and count are written through `onEdit`, which shows them at once: they are the
 * fields people flip back and forth, and waiting on a round trip for each makes that miserable.
 *
 * @returns the fields, sized by the Tab or the window
 */
export function CollectionEntryForm({
    entry,
    printing,
    twin,
    hidesQuantity = false,
    onEdit,
    onSplit,
    onMerge,
}: CollectionEntryFormProps) {
    const [t] = useTranslation("collection");
    const [tg, i18n] = useTranslation();

    // The price is held as text, not as a number: a half-typed "12," is not a
    // number yet, and re-formatting it on every keystroke fights the cursor.
    const [price, setPrice] = useState("");
    const [busy, setBusy] = useState(false);
    const [splitting, setSplitting] = useState("");
    // The languages the card exists in, asked for once per printing. Only the
    // catalog knows them: a printing *is* a language, so the list cannot be
    // derived from the card on screen.
    const [languages, setLanguages] = useState<Array<PrintingLanguageResponse>>([]);

    useEffect(() => {
        setPrice(entry.purchase_price_cents != null ? (entry.purchase_price_cents / 100).toFixed(2) : "");
        setSplitting("");
    }, [entry.uuid, entry.purchase_price_cents]);

    const printingId = entry.printing;
    useEffect(() => {
        let dropped = false;
        setLanguages([]);
        void Api.printings.languages(printingId).then((response) => {
            if (!dropped) setLanguages(response.languages);
        });
        return () => {
            dropped = true;
        };
    }, [printingId]);

    // Only the finishes this printing was actually produced in. Recording an
    // etched copy of a card that was never etched is not a state the collection
    // should be able to reach. The one it already carries stays offered
    // regardless, so a row that predates this cannot become un-saveable.
    const available = FINISH_ORDER.filter(
        (finish) => finish === entry.finish || (printing?.finishes ?? []).includes(FINISH_ON_SCRYFALL[finish]),
    );

    /**
     * Reads the typed price back into cents, or `null` when the field is empty
     *
     * @returns the price in cents, `null` to clear it, or `undefined` when it is not a number
     */
    function priceInCents(): number | null | undefined {
        const trimmed = price.trim();
        if (trimmed === "") return null;
        const parsed = Number(trimmed.replace(",", "."));
        if (!Number.isFinite(parsed) || parsed < 0) return undefined;
        return Math.round(parsed * 100);
    }

    /**
     * Writes the typed price, leaving the field alone when it is not a number
     */
    function commitPrice() {
        const cents = priceInCents();
        if (cents === undefined) {
            notify.error(t("toast.invalid-price"));
            return;
        }
        if (cents === entry.purchase_price_cents) return;
        onEdit({ purchase_price_cents: cents });
    }

    /**
     * Moves the typed number of copies out of this stack into a new one
     */
    async function split() {
        const quantity = Number(splitting);
        if (!Number.isInteger(quantity) || quantity < 1 || quantity >= entry.quantity) {
            notify.error(t("toast.invalid-split"));
            return;
        }

        setBusy(true);
        try {
            await onSplit(quantity);
            setSplitting("");
        } finally {
            setBusy(false);
        }
    }

    /**
     * Folds this stack together with the identical one next to it
     */
    async function merge() {
        if (twin === null) return;

        setBusy(true);
        try {
            await onMerge(twin);
        } finally {
            setBusy(false);
        }
    }

    return (
        <div className={"flex flex-col gap-5"}>
            <div className={"grid gap-4 sm:not-in-data-tab:grid-cols-2 @md:grid-cols-2"}>
                {!hidesQuantity && (
                    <Field>
                        <Label>{t("label.quantity")}</Label>
                        <Input
                            type={"number"}
                            min={1}
                            value={entry.quantity}
                            onChange={(event) => {
                                const quantity = Number(event.target.value);
                                if (Number.isInteger(quantity) && quantity >= 1) onEdit({ quantity });
                            }}
                        />
                    </Field>
                )}

                <Field>
                    <Label>{t("label.condition")}</Label>
                    {/* A listbox rather than a native select: the value is
                        typed, so the grade needs no cast back out of the
                        change event. */}
                    <Listbox value={entry.condition} onChange={(condition) => onEdit({ condition })}>
                        {CONDITION_ORDER.map((condition) => (
                            <ListboxOption key={condition} value={condition}>
                                <ListboxLabel>{conditionLabel(tg, condition)}</ListboxLabel>
                            </ListboxOption>
                        ))}
                    </Listbox>
                </Field>

                <Field>
                    <Label>{t("label.finish")}</Label>
                    <Listbox value={entry.finish} onChange={(finish) => onEdit({ finish })}>
                        {available.map((finish) => (
                            <ListboxOption key={finish} value={finish}>
                                <ListboxLabel>{finishLabel(tg, finish)}</ListboxLabel>
                            </ListboxOption>
                        ))}
                    </Listbox>
                </Field>

                {languages.length > 1 && (
                    <Field>
                        <Label>{t("label.language")}</Label>
                        {/* Changing the language means pointing the stack
                            at the same card's printing in that language:
                            Scryfall gives every language its own id, and
                            that id is what the stack stores. */}
                        <Listbox value={entry.printing} onChange={(printing) => onEdit({ printing })}>
                            {languages.map((language) => (
                                <ListboxOption key={language.id} value={language.id}>
                                    <ListboxLabel>{languageName(language.lang, i18n.language)}</ListboxLabel>
                                </ListboxOption>
                            ))}
                        </Listbox>
                        <Description>{t("description.entry-language")}</Description>
                    </Field>
                )}

                <Field>
                    <Label>{t("label.purchase-price")}</Label>
                    <Input
                        type={"text"}
                        inputMode={"decimal"}
                        value={price}
                        placeholder={"0.00"}
                        onChange={(event) => setPrice(event.target.value)}
                        onBlur={commitPrice}
                    />
                    <Description>{t("description.purchase-price")}</Description>
                </Field>

                <Field>
                    <Label>{t("label.acquired-at")}</Label>
                    <Input
                        type={"date"}
                        value={entry.acquired_at ?? ""}
                        onChange={(event) =>
                            onEdit({ acquired_at: event.target.value === "" ? null : event.target.value })
                        }
                    />
                </Field>

                <SwitchField>
                    <Label>{tg("label.signed")}</Label>
                    <Description>{t("description.signed")}</Description>
                    <Switch
                        name={"signed"}
                        color={"lime"}
                        checked={entry.signed}
                        onChange={(signed) => onEdit({ signed })}
                    />
                </SwitchField>
            </div>

            <div className={"flex flex-col gap-3 border-t border-zinc-950/10 pt-5 dark:border-white/10"}>
                <Text className={"text-xs"}>{t("description.split-entry")}</Text>
                <div className={"flex flex-wrap items-end gap-3"}>
                    <Field className={"w-32"}>
                        <Label>{t("label.split-quantity")}</Label>
                        <Input
                            type={"number"}
                            min={1}
                            max={entry.quantity - 1}
                            value={splitting}
                            disabled={entry.quantity < 2}
                            onChange={(event) => setSplitting(event.target.value)}
                        />
                    </Field>
                    <Button
                        outline
                        disabled={busy || entry.quantity < 2 || splitting === ""}
                        onClick={() => void split()}
                    >
                        {t("button.split-entry")}
                    </Button>
                    {twin !== null && (
                        <Button outline disabled={busy} onClick={() => void merge()}>
                            {t("button.merge-entries")}
                        </Button>
                    )}
                </div>
            </div>
        </div>
    );
}
