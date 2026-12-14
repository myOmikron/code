import { Button, Dropdown, DropdownButton, DropdownItem, DropdownLabel, DropdownMenu } from "components";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { PrimaryButton } from "src/components/primary-button";

/** A card in the main deck that could lead it */
export type CommanderChoice = {
    /** The deck slot */
    uuid: string;
    /** The card's name */
    name: string;
};

/**
 * The properties for {@link DeckCommanderPicker}
 */
export type DeckCommanderPickerProps = {
    /** The cards that could lead the deck, at least one */
    choices: Array<CommanderChoice>;
    /** Moves a card into the command zone */
    onMake: (choice: CommanderChoice) => Promise<void>;
    /** Whether this is the screen's main action */
    primary?: boolean;
};

/**
 * Makes one of the deck's cards its commander: a button for a single choice, a menu for several.
 *
 * @returns the button or menu
 */
export function DeckCommanderPicker({ choices, onMake, primary = false }: DeckCommanderPickerProps) {
    const [t] = useTranslation("advisor");
    const [busy, setBusy] = useState(false);

    /**
     * Makes a card the commander, one move at a time
     *
     * @param choice the card
     */
    async function make(choice: CommanderChoice) {
        if (busy) return;
        setBusy(true);
        try {
            await onMake(choice);
        } finally {
            setBusy(false);
        }
    }

    if (choices.length === 1) {
        const [only] = choices;
        const label = t("button.make-commander", { name: only.name });
        return primary ? (
            <PrimaryButton disabled={busy} onClick={() => void make(only)}>
                {label}
            </PrimaryButton>
        ) : (
            <Button outline disabled={busy} onClick={() => void make(only)}>
                {label}
            </Button>
        );
    }

    return (
        <Dropdown>
            {primary ? (
                <DropdownButton color={"lime"} disabled={busy}>
                    {t("button.choose-commander")}
                </DropdownButton>
            ) : (
                <DropdownButton outline disabled={busy}>
                    {t("button.choose-commander")}
                </DropdownButton>
            )}
            <DropdownMenu anchor={"bottom"} className={"z-50"}>
                {choices.map((choice) => (
                    <DropdownItem key={choice.uuid} onClick={() => void make(choice)}>
                        <DropdownLabel>{choice.name}</DropdownLabel>
                    </DropdownItem>
                ))}
            </DropdownMenu>
        </Dropdown>
    );
}
