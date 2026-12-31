import { ExclamationTriangleIcon } from "@heroicons/react/20/solid";
import { Button } from "components";
import { useTranslation } from "react-i18next";
import { CommanderChoice, DeckCommanderPicker } from "src/components/deck-commander-picker";

/**
 * The properties for {@link DeckAdvisorCommanderBanner}
 */
export type DeckAdvisorCommanderBannerProps = {
    /** The card the advisor guesses as commander, `null` before it answers or without one */
    guess: string | null;
    /** The cards in the deck that could lead it */
    choices: Array<CommanderChoice>;
    /** Moves a card into the command zone */
    onMake: (choice: CommanderChoice) => Promise<void>;
    /** Opens the command zone to pick one */
    onChoose: () => void;
};

/**
 * Warns that the deck has no commander, so the advisor follows a guess.
 *
 * @returns the banner
 */
export function DeckAdvisorCommanderBanner({ guess, choices, onMake, onChoose }: DeckAdvisorCommanderBannerProps) {
    const [t] = useTranslation("advisor");

    return (
        <div
            className={
                "flex flex-col gap-3 rounded-(--radius-card) bg-(--surface-card) p-4 shadow-(--shadow-card-sm) ring-1 ring-amber-500/30 sm:not-in-data-tab:flex-row sm:not-in-data-tab:items-center @lg:flex-row @lg:items-center dark:ring-amber-400/30"
            }
        >
            <ExclamationTriangleIcon
                className={"size-5 shrink-0 text-amber-500 dark:text-amber-400"}
                aria-hidden={"true"}
            />
            <div className={"min-w-0 flex-1"}>
                <p className={"text-sm font-medium text-zinc-950 dark:text-white"}>{t("heading.no-commander")}</p>
                <p className={"text-xs text-zinc-600 dark:text-zinc-400"}>
                    {guess === null
                        ? t("description.no-commander-hint")
                        : t("description.no-commander-guess", { name: guess })}
                </p>
            </div>
            {choices.length === 0 ? (
                <Button outline onClick={onChoose}>
                    {t("button.choose-commander")}
                </Button>
            ) : (
                <DeckCommanderPicker choices={choices} onMake={onMake} />
            )}
        </div>
    );
}
