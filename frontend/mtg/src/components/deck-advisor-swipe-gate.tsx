import { ChevronLeftIcon } from "@heroicons/react/20/solid";
import { Text } from "components";
import { useTranslation } from "react-i18next";
import { CommanderChoice, DeckCommanderPicker } from "src/components/deck-commander-picker";
import { useShortcuts } from "src/utils/use-shortcuts";

/**
 * The properties for {@link DeckAdvisorSwipeGate}
 */
export type DeckAdvisorSwipeGateProps = {
    /** The card the advisor guesses as commander, `null` before it answers or without one */
    guess: string | null;
    /** The cards in the deck that could lead it */
    choices: Array<CommanderChoice>;
    /** Moves a card into the command zone */
    onMake: (choice: CommanderChoice) => Promise<void>;
    /** Swipes without a commander */
    onAnyway: () => void;
    /** Back to the advisor */
    onClose: () => void;
};

/**
 * Stands in front of card swiping while the deck has no commander.
 *
 * @returns the full-screen overlay
 */
export function DeckAdvisorSwipeGate({ guess, choices, onMake, onAnyway, onClose }: DeckAdvisorSwipeGateProps) {
    const [t] = useTranslation("advisor");

    useShortcuts({ escape: onClose });

    return (
        <div
            className={
                "fixed inset-0 z-40 flex flex-col bg-(--surface-page) pb-[env(safe-area-inset-bottom)] text-zinc-950 dark:text-white"
            }
        >
            <header className={"mx-auto flex w-full max-w-md items-center px-2 pt-3 lg:max-w-310 lg:px-8"}>
                <button
                    type={"button"}
                    onClick={onClose}
                    aria-label={t("accessibility.swipe-close")}
                    className={"flex size-11 items-center justify-center rounded-full"}
                >
                    <ChevronLeftIcon className={"size-6"} />
                </button>
            </header>
            <div className={"flex flex-1 items-center justify-center px-6"}>
                <div className={"flex max-w-sm flex-col items-center gap-4 text-center"}>
                    <p className={"text-2xl font-extrabold"}>{t("heading.no-commander")}</p>
                    <Text>
                        {guess === null
                            ? t("description.no-commander-hint")
                            : t("description.no-commander-guess", { name: guess })}
                    </Text>
                    {choices.length > 0 && <DeckCommanderPicker choices={choices} onMake={onMake} primary />}
                    <button
                        type={"button"}
                        onClick={onAnyway}
                        className={
                            "text-sm font-semibold text-zinc-500 underline-offset-2 hover:underline dark:text-zinc-400"
                        }
                    >
                        {t("button.swipe-anyway")}
                    </button>
                </div>
            </div>
        </div>
    );
}
