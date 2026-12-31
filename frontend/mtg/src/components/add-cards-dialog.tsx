import { Dialog, DialogBody, DialogTitle, Listbox, ListboxLabel, ListboxOption } from "components";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { DeckZone } from "src/api/generated";
import { AddCardsPanel } from "src/components/add-cards-panel";
import type { AddCardsPanelProps } from "src/components/add-cards-panel";
import type { SearchConstraint } from "src/components/card-search-panel";
import { useDeckLabels, ZONE_ORDER } from "src/components/deck-labels";
import { preferOf } from "src/utils/default-printing";
import { useDefaultPrintingOrder } from "src/utils/use-default-printing-order";

/**
 * The properties for {@link AddCardsDialog}
 */
export type AddCardsDialogProps = Pick<
    AddCardsPanelProps,
    | "clearNameSearches"
    | "countOf"
    | "graph"
    | "graphIdentity"
    | "includedOf"
    | "markOf"
    | "onAdd"
    | "onRemove"
    | "onResults"
> & {
    /** Whether the dialog is on screen */
    open: boolean;
    /** Which zone a picked card goes into */
    zone: DeckZone;
    /** The zones this deck format offers */
    zones?: Array<DeckZone>;
    /** Records a different zone to file into */
    onChangeZone: (zone: DeckZone) => void;
    /** What the search is held to: the format, and the colours the deck may play */
    constraints: Array<SearchConstraint>;
    /** Closes the dialog */
    onClose: () => void;
};

/** The properties for {@link ZoneChoice} */
export type ZoneChoiceProps = {
    /** The zone picked now */
    zone: DeckZone;
    /** The zones on offer */
    zones: Array<DeckZone>;
    /** Picks another one */
    onChange: (zone: DeckZone) => void;
};

/**
 * Which zone added cards go into
 *
 * @returns the list to pick from
 */
export function ZoneChoice({ zone, zones, onChange }: ZoneChoiceProps) {
    const [t] = useTranslation("deck");
    const labels = useDeckLabels();
    return (
        <Listbox value={zone} aria-label={t("label.add-to-zone")} onChange={onChange} className={"w-56"}>
            {zones.map((option) => (
                <ListboxOption key={option} value={option}>
                    <ListboxLabel>{t("label.add-to", { zone: labels.zone(option) })}</ListboxLabel>
                </ListboxOption>
            ))}
        </Listbox>
    );
}

/**
 * Searching for cards with the whole window to do it in.
 *
 * Building a deck is a long run of searches, so the search gets the room and
 * the deck stays where it was: the dialog does not close on a hit, it counts up
 * what went in and names the last few. Squeezing the same search into a column
 * beside the list gave both halves too little to be usable.
 *
 * @returns the dialog
 */
export function AddCardsDialog({
    open,
    zone,
    zones = ZONE_ORDER,
    onChangeZone,
    onClose,
    ...target
}: AddCardsDialogProps) {
    const [t] = useTranslation("deck");
    const { order } = useDefaultPrintingOrder();
    const [twoColumns, setTwoColumns] = useState(false);

    return (
        <Dialog open={open} onClose={onClose} size={"6xl"}>
            <DialogTitle>{t("heading.add-cards")}</DialogTitle>
            <DialogBody className={"!mt-3"}>
                <AddCardsPanel
                    {...target}
                    unique={"cards"}
                    prefer={preferOf(order)}
                    twoColumns={twoColumns}
                    onChangeTwoColumns={setTwoColumns}
                    lead={<ZoneChoice zone={zone} zones={zones} onChange={onChangeZone} />}
                />
            </DialogBody>
        </Dialog>
    );
}
