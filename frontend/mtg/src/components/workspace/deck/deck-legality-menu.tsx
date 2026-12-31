import { CheckCircleIcon, ExclamationTriangleIcon, UserGroupIcon } from "@heroicons/react/20/solid";
import clsx from "clsx";
import {
    Dropdown,
    DropdownButton,
    DropdownHeading,
    DropdownItem,
    DropdownLabel,
    DropdownMenu,
    DropdownSection,
} from "components";
import { useTranslation } from "react-i18next";
import { deckViolationLabel } from "src/components/deck-header-bar";
import { useDeckLabels } from "src/components/deck-labels";
import type { CardFocus } from "src/utils/card-focus";
import { isBracketViolation } from "src/utils/deck-rules";
import type { DeckLegality } from "src/utils/deck-rules";

/** The properties for {@link DeckLegalityMenu} */
export type DeckLegalityMenuProps = {
    /** What format and bracket have to say about the deck */
    legality: DeckLegality;
    /** The deck's format */
    format: string;
    /** Narrows the Tab to the cards of a remark */
    onFocus: (focus: CardFocus) => void;
};

/**
 * Whether the deck keeps to its format, and what its table agreed on
 *
 * @returns the button and its menu
 */
export function DeckLegalityMenu({ legality, format, onFocus }: DeckLegalityMenuProps) {
    const [t] = useTranslation("deck");
    const labels = useDeckLabels();
    const remarks = legality.deck.length + (legality.slots.size > 0 ? 1 : 0);
    const clean = remarks === 0;
    const violations = legality.deck.filter((violation) => !isBracketViolation(violation));
    const summary = clean ? t("label.legal") : t("label.remarks", { count: remarks });
    const marked = t("label.cards-with-remarks", { count: legality.slots.size });
    const Mark = clean ? CheckCircleIcon : ExclamationTriangleIcon;

    return (
        <Dropdown>
            <DropdownButton
                plain={true}
                aria-label={summary}
                className={clsx(
                    "h-8 shrink-0 items-center! rounded-(--radius-pill) px-1.5! py-0! text-xs/4! font-medium ring-1 *:data-[slot=icon]:my-0! *:data-[slot=icon]:size-4!",
                    clean
                        ? "bg-emerald-500/10 text-emerald-700! ring-emerald-600/20 dark:text-emerald-300! dark:ring-emerald-400/25"
                        : "bg-amber-500/10 text-amber-700! ring-amber-600/20 dark:text-amber-300! dark:ring-amber-400/25",
                )}
            >
                <Mark />
                <span className={"@max-xl:sr-only"}>{summary}</span>
            </DropdownButton>
            <DropdownMenu anchor={"bottom end"} className={"min-w-[min(18rem,calc(100vw-2rem))]"}>
                <DropdownSection>
                    <DropdownHeading>{labels.format(format)}</DropdownHeading>
                    {violations.map((violation) => (
                        <DropdownItem key={violation.kind}>
                            <ExclamationTriangleIcon />
                            <DropdownLabel>{deckViolationLabel(t, violation)}</DropdownLabel>
                        </DropdownItem>
                    ))}
                    {legality.slots.size > 0 && (
                        <DropdownItem
                            onClick={() => onFocus({ label: marked, names: [], uuids: [...legality.slots.keys()] })}
                        >
                            <ExclamationTriangleIcon />
                            <DropdownLabel>{marked}</DropdownLabel>
                        </DropdownItem>
                    )}
                    {violations.length === 0 && legality.slots.size === 0 && (
                        <DropdownItem>
                            <CheckCircleIcon />
                            <DropdownLabel>{t("label.legal")}</DropdownLabel>
                        </DropdownItem>
                    )}
                </DropdownSection>
                {legality.houseRules.length > 0 && (
                    <DropdownSection>
                        <DropdownHeading>{t("label.house-rules")}</DropdownHeading>
                        {legality.houseRules.map((rule) => (
                            <DropdownItem
                                key={rule.kind}
                                disabled={!("cards" in rule)}
                                onClick={
                                    "cards" in rule
                                        ? () => onFocus({ label: labels.houseRule(rule), names: rule.cards, uuids: [] })
                                        : undefined
                                }
                            >
                                <UserGroupIcon />
                                <DropdownLabel>{labels.houseRule(rule)}</DropdownLabel>
                            </DropdownItem>
                        ))}
                    </DropdownSection>
                )}
            </DropdownMenu>
        </Dropdown>
    );
}
