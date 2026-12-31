import { LockClosedIcon } from "@heroicons/react/20/solid";
import clsx from "clsx";
import { useTranslation } from "react-i18next";
import type { DeckZone } from "src/api/generated";
import { useDeckLabels } from "src/components/deck-labels";
import { useHeldCard } from "src/components/workspace/use-card-drop";
import type { HoveringCard } from "src/components/workspace/use-card-drop";
import { deckKey } from "src/workspace/deck/deck-key";
import type { SubjectRef } from "src/workspace/subjects";

/** The properties for {@link DeckDropBar} */
export type DeckDropBarProps = {
    /** The deck of the Tab */
    deck: SubjectRef;
    /** The zones its format has */
    zones: Array<DeckZone>;
    /** Whether the reader may edit it */
    writable: boolean;
    /** What is held over the Tab */
    over: HoveringCard | null;
};

/**
 * What a cards Tab says while a card is dragged: every zone to drop it at, the empty ones too, or
 * that the deck takes nothing. It lies over the cards, so that nothing moves under the pointer.
 *
 * @returns the bar, nothing while no card is dragged
 */
export function DeckDropBar({ deck, zones, writable, over }: DeckDropBarProps) {
    const [t] = useTranslation("workspace-drag");
    const labels = useDeckLabels();
    const card = useHeldCard();
    if (card === null) return null;

    const own = card.from === "deck" && deckKey(card.deck) === deckKey(deck);
    if (!writable) {
        return (
            <>
                {!own && (
                    <span
                        aria-hidden={true}
                        className={"pointer-events-none absolute inset-0 z-20 bg-(--surface-card)/70"}
                    />
                )}
                <p
                    data-drop-refused={true}
                    className={
                        "pointer-events-none absolute inset-x-3 bottom-3 z-20 flex items-center justify-center gap-2 rounded-xl bg-white px-3 py-3 text-sm font-medium text-zinc-600 shadow-lg ring-1 ring-zinc-950/10 dark:bg-zinc-800 dark:text-zinc-300 dark:ring-white/10"
                    }
                >
                    <LockClosedIcon className={"size-4 shrink-0"} />
                    {t("description.drop-read-only")}
                </p>
            </>
        );
    }

    const copies = card.from === "search" ? 1 : card.entry.quantity;
    const zone = over?.place.to === "deck" ? over.place.zone : null;
    return (
        <div
            className={
                "absolute inset-x-3 bottom-3 z-20 flex flex-col gap-1.5 rounded-xl bg-white p-1.5 shadow-lg ring-1 ring-zinc-950/10 dark:bg-zinc-800 dark:ring-white/10"
            }
        >
            <ul className={"grid grid-cols-2 gap-1.5 @md:flex"}>
                {zones.map((option) => {
                    const here = own && card.from === "deck" && card.entry.zone === option;
                    return (
                        <li
                            key={option}
                            data-drop-zone={option}
                            aria-current={zone === option ? "true" : undefined}
                            className={clsx(
                                "flex min-w-0 flex-1 items-center justify-center rounded-lg px-1.5 py-2.5 text-xs font-medium @md:py-3 @md:text-sm",
                                zone === option
                                    ? "bg-lime-400 text-zinc-950"
                                    : here
                                      ? "text-zinc-400 dark:text-zinc-500"
                                      : "bg-zinc-950/5 text-zinc-700 dark:bg-white/10 dark:text-zinc-200",
                            )}
                        >
                            <span className={"pointer-events-none truncate"}>{labels.zone(option)}</span>
                        </li>
                    );
                })}
            </ul>
            {copies > 1 && (
                <p className={"px-1.5 text-center text-xs text-zinc-600 dark:text-zinc-400"}>
                    {over?.all === true
                        ? t("description.drop-hint-all", { copies })
                        : t("description.drop-hint", { copies })}
                </p>
            )}
        </div>
    );
}
