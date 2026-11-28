import {
    Description,
    HorizontalField,
    HorizontalFieldDivider,
    Label,
    Listbox,
    ListboxLabel,
    ListboxOption,
    Subheading,
} from "components";
import { useTranslation } from "react-i18next";
import { DefaultPrintingOrder } from "src/api/generated";
import { useDefaultPrintingOrder } from "src/utils/use-default-printing-order";

/**
 * Decks & Collections: which printing a card added by its name alone gets.
 *
 * Stored on the Account, so it holds on every device.
 *
 * @returns the settings section
 */
export function DefaultPrintingSettings() {
    const [t] = useTranslation("profile");
    const { order, ready, save } = useDefaultPrintingOrder();

    return (
        <div className={"flex flex-col gap-8"}>
            <Subheading>{t("heading.decks-collections")}</Subheading>
            <HorizontalField>
                <Label>{t("label.default-printing-order")}</Label>
                <Description>{t("description.default-printing-order")}</Description>
                <HorizontalFieldDivider />
                <Listbox value={order} onChange={save} disabled={!ready}>
                    <ListboxOption value={DefaultPrintingOrder.CheapestFirst}>
                        <ListboxLabel>{t("label.printing-cheapest-first")}</ListboxLabel>
                    </ListboxOption>
                    <ListboxOption value={DefaultPrintingOrder.NewestFirst}>
                        <ListboxLabel>{t("label.printing-newest-first")}</ListboxLabel>
                    </ListboxOption>
                </Listbox>
            </HorizontalField>
        </div>
    );
}
