import { ExclamationTriangleIcon, MinusIcon, PlusIcon } from "@heroicons/react/20/solid";
import { Strong } from "components";
import type { HTMLAttributes } from "react";
import { useTranslation } from "react-i18next";
import type { DeckCardResponse } from "src/api/generated";
import { contextMenuTrigger } from "src/components/context-menu";
import { violationLabel } from "src/components/deck-card-row";
import type { CardContext } from "src/components/workspace/deck/deck-groups";
import { pointerCard } from "src/utils/use-pointer-card";

/**
 * What a row needs so that the pointer, the focus and the card menu know its card
 *
 * @param card the Deck entry
 * @param context the deck around it
 *
 * @returns the attributes for the row's element
 */
export function cardRow(
    card: DeckCardResponse,
    context: Pick<CardContext, "onActivate" | "onMenu">,
): HTMLAttributes<HTMLElement> {
    const { onActivate, onMenu } = context;
    return {
        ...pointerCard(card.uuid),
        onMouseEnter: () => onActivate?.(card),
        onMouseLeave: () => onActivate?.(null),
        onFocus: () => onActivate?.(card),
        onBlur: () => onActivate?.(null),
        ...(onMenu === undefined ? {} : contextMenuTrigger((at) => onMenu(card, at))),
    };
}

/** The properties for {@link QuantityStepper} */
export type QuantityStepperProps = {
    /** The Deck entry */
    card: DeckCardResponse;
    /** Changes the number of copies, left out where the deck is only looked at */
    onChange?: (card: DeckCardResponse, quantity: number) => void;
};

/**
 * How many copies a Deck entry holds, with the way to change that
 *
 * @returns the number, between its buttons where it can be changed
 */
export function QuantityStepper({ card, onChange }: QuantityStepperProps) {
    const [t] = useTranslation("deck");
    if (onChange === undefined) return <Strong className={"tabular-nums"}>{card.quantity}</Strong>;
    const button =
        "rounded-(--radius-control) p-1 text-zinc-500 transition hover:bg-lime-400/15 hover:text-lime-700 dark:text-zinc-400 dark:hover:text-lime-300";
    return (
        <span className={"inline-flex items-center"}>
            <button
                type={"button"}
                aria-label={t("accessibility.decrease-quantity")}
                onClick={() => onChange(card, card.quantity - 1)}
                className={button}
            >
                <MinusIcon className={"size-4"} />
            </button>
            <Strong className={"w-6 text-center tabular-nums"}>{card.quantity}</Strong>
            <button
                type={"button"}
                aria-label={t("accessibility.increase-quantity")}
                onClick={() => onChange(card, card.quantity + 1)}
                className={button}
            >
                <PlusIcon className={"size-4"} />
            </button>
        </span>
    );
}

/** The properties for {@link RemarkMark} */
export type RemarkMarkProps = {
    /** The Deck entry */
    card: DeckCardResponse;
    /** What is wrong with each Deck entry */
    violations: CardContext["violations"];
};

/**
 * Marks a card the format has something to say about, with the reason as its title
 *
 * @returns the mark, nothing for a card that is fine
 */
export function RemarkMark({ card, violations }: RemarkMarkProps) {
    const [t] = useTranslation("deck");
    const [first] = violations.get(card.uuid) ?? [];
    if (first === undefined) return null;
    const reason = violationLabel(t, first, card.zone);
    return (
        <span title={reason} className={"shrink-0"}>
            <ExclamationTriangleIcon className={"size-4 text-amber-600 dark:text-amber-400"} />
            <span className={"sr-only"}>{reason}</span>
        </span>
    );
}
