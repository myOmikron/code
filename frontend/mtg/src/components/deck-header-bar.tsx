import {
    ArrowUturnLeftIcon,
    ArrowUturnRightIcon,
    CheckCircleIcon,
    ExclamationTriangleIcon,
    FunnelIcon,
    MagnifyingGlassIcon,
    PlusIcon,
    TagIcon,
    UserGroupIcon,
    XMarkIcon,
} from "@heroicons/react/20/solid";
import clsx from "clsx";
import {
    Dropdown,
    DropdownButton,
    DropdownHeading,
    DropdownItem,
    DropdownLabel,
    DropdownMenu,
    DropdownSection,
    Input,
    InputGroup,
    Strong,
    Text,
} from "components";
import { PrimaryButton } from "src/components/primary-button";
import type { Ref } from "react";
import { useTranslation } from "react-i18next";
import type { BracketRulesResponse } from "src/api/generated";
import { DeckBracketMenu } from "src/components/deck-bracket-menu";
import { useDeckLabels } from "src/components/deck-labels";
import { DeckViewControls } from "src/components/deck-view-controls";
import type { DeckTileSize, DeckView } from "src/components/deck-view-controls";
import { ManaCost } from "src/components/mana-cost";
import type { DeckGrouping, DeckSort } from "src/utils/deck-grouping";
import type { CardFocus } from "src/utils/card-focus";
import type { DeckLegality, DeckViolation } from "src/utils/deck-rules";
import { isBracketViolation } from "src/utils/deck-rules";
import type { Translate } from "src/utils/translate";

/** How the undo and redo buttons look */
const STEP_BUTTON =
    "shrink-0 rounded-(--radius-control) p-1.5 text-zinc-500 transition hover:bg-lime-400/15 hover:text-lime-700 disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-zinc-500 dark:text-zinc-400 dark:hover:bg-lime-400/15 dark:hover:text-lime-300 dark:disabled:hover:text-zinc-400";

/**
 * The properties for {@link DeckHeaderBar}
 */
export type DeckHeaderBarProps = {
    /** What the format and the bracket have to say about the deck */
    legality: DeckLegality;
    /** What the deck is built for */
    format: string;
    /** How many cards the format wants, `null` when it names no number */
    target: number | null;
    /** The Commander brackets, empty for a format that has none */
    brackets: Array<BracketRulesResponse>;
    /** Which bracket the deck claims, `null` when it claims none */
    bracket: number | null;
    /** How the cards are laid out */
    view: DeckView;
    /** What the list is broken up by */
    grouping: DeckGrouping;
    /** What the cards inside a group are ordered by */
    sort: DeckSort;
    /** How big the cards are drawn */
    size: DeckTileSize;
    /** Whether the search within the deck is visible */
    searchOpen: boolean;
    /** The card name being searched for */
    searchQuery: string;
    /** Opens and focuses the search within the deck */
    onOpenSearch: () => void;
    /** Changes the search within the deck */
    onChangeSearch: (query: string) => void;
    /** Closes and clears the search within the deck */
    onCloseSearch: () => void;
    /** Records a different layout */
    onChangeView: (view: DeckView) => void;
    /** Records a different card size */
    onChangeSize: (size: DeckTileSize) => void;
    /** Records a different grouping */
    onChangeGrouping: (grouping: DeckGrouping) => void;
    /** Records a different order */
    onChangeSort: (sort: DeckSort) => void;
    /** Whether the cards carry the Physical deck's marks */
    physical?: boolean;
    /** Turns the Physical deck's marks on or off, absent where the reader may not see the Physical deck */
    onChangePhysical?: (physical: boolean) => void;
    /** Opens the card search */
    onAdd: () => void;
    /** Opens the house rules, colours included */
    onEditRuleZero: () => void;
    /** The remark the deck view is filtered down to, `null` while it shows everything */
    focus: CardFocus | null;
    /** Filters the deck view down to one remark's cards */
    onFocus: (focus: CardFocus) => void;
    /** Shows every card again */
    onClearFocus: () => void;
    /** Opens the tag manager; absent for a reader who may not change tags */
    onManageTags?: () => void;
    /** Records a claimed bracket */
    onChangeBracket: (bracket: number | null) => void;
    /** Whether there is a Deck change to undo */
    canUndo: boolean;
    /** Whether there is an undone Deck change to redo */
    canRedo: boolean;
    /** Takes back the latest Deck change; absent for a reader without the Deck history */
    onUndo?: () => void;
    /** Applies the latest undone Deck change again; absent for a reader without the Deck history */
    onRedo?: () => void;
    /** The bar itself, for a page that has to know how much room it takes */
    ref?: Ref<HTMLDivElement>;
    /** The search field, so its keyboard shortcut can focus it */
    searchRef?: Ref<HTMLInputElement>;
};

/**
 * Where the deck stands, and everything it takes to change that.
 *
 * Two lines that hold their shape on a phone: the card count and colours
 * stacked small, the bracket, the remarks, undo, redo, search and tags on
 * top, and the layout with the add button below it. Nothing wraps into a wall, because the
 * things that are set rarely — colours, bracket, grouping — sit behind one tap
 * each, and the two that are used constantly, adding a card and switching the
 * layout, are always one tap away.
 *
 * @returns the bar
 */
export function DeckHeaderBar({
    legality,
    format,
    target,
    brackets,
    bracket,
    view,
    grouping,
    sort,
    size,
    searchOpen,
    searchQuery,
    onOpenSearch,
    onChangeSearch,
    onCloseSearch,
    onChangeView,
    onChangeSize,
    onChangeGrouping,
    onChangeSort,
    physical,
    onChangePhysical,
    onAdd,
    onEditRuleZero,
    focus,
    onFocus,
    onClearFocus,
    onManageTags,
    ref,
    searchRef,
    onChangeBracket,
    canUndo,
    canRedo,
    onUndo,
    onRedo,
}: DeckHeaderBarProps) {
    const [t] = useTranslation("deck");
    const [tg] = useTranslation();
    const labels = useDeckLabels();

    const remarks = legality.deck.length + (legality.slots.size > 0 ? 1 : 0);
    const clean = remarks === 0;
    // The bracket's rules are read out in its own menu, kept ones included, so
    // the format section keeps only what the format itself asks.
    const formatViolations = legality.deck.filter((violation) => !isBracketViolation(violation));

    return (
        <div
            ref={ref}
            className={
                "sticky top-0 z-20 flex flex-col gap-2 rounded-(--radius-card) bg-zinc-200/90 px-3 py-2.5 shadow-(--shadow-card-md) ring-1 ring-zinc-950/10 backdrop-blur-xl sm:px-5 sm:py-3 dark:bg-zinc-800/90 dark:ring-white/15"
            }
        >
            {/* Wraps, and the add button grows into whatever is left: on a phone
                the deck's stand and identity share a line with undo, redo,
                search and tags, and the layout controls take the second one
                with the add button, instead of it being pushed off the screen.
                Its buttons keep the small padding on touch screens too, or
                that line would not fit a 390px phone. */}
            <div className={"flex flex-wrap items-center gap-x-1.5 gap-y-2 sm:gap-2"}>
                {/* Count over colours, both small, so they take one line's
                    height together. The colours are drawn for every deck,
                    colourless ones included: this is one of the two ways into
                    the house rules, and a deck with no commander yet is exactly
                    the deck whose colours somebody is about to claim by hand. */}
                <span className={"flex shrink-0 flex-col items-start"}>
                    <span className={"flex items-baseline gap-0.5 px-0.5 leading-none"}>
                        <Strong className={"text-sm/4 tabular-nums"}>{legality.cards}</Strong>
                        {target !== null && <Text className={"text-xs/4!"}>{`/ ${target}`}</Text>}
                    </span>
                    <button
                        type={"button"}
                        onClick={onEditRuleZero}
                        aria-label={t("label.colors")}
                        title={t("label.colors")}
                        className={
                            "rounded-(--radius-control) px-0.5 py-0.5 hover:bg-lime-400/15 dark:hover:bg-lime-400/15"
                        }
                    >
                        <ManaCost
                            symbolClassName={"size-3.5"}
                            value={
                                legality.allowedColors.length === 0
                                    ? "{C}"
                                    : legality.allowedColors.map((color) => `{${color}}`).join("")
                            }
                        />
                    </button>
                </span>

                {/* One button for the whole subject: what the deck claims,
                    what it plays as, and every rule behind that. */}
                <DeckBracketMenu
                    brackets={brackets}
                    bracket={bracket}
                    counts={legality}
                    onChange={onChangeBracket}
                    onFocus={onFocus}
                    className={
                        "h-8 shrink-0 items-center! py-0! *:data-[slot=icon]:my-0! *:data-[slot=icon]:size-3.5! max-sm:px-1.5! max-sm:text-xs/4! sm:h-9 sm:*:data-[slot=icon]:size-4!"
                    }
                />

                <Dropdown>
                    <DropdownButton
                        plain={true}
                        aria-label={clean ? t("label.legal") : t("label.remarks", { count: remarks })}
                        className={clsx(
                            "h-8 shrink-0 items-center! rounded-(--radius-pill) px-1.5! py-0! text-xs/4! font-medium ring-1 *:data-[slot=icon]:my-0! *:data-[slot=icon]:size-3.5! sm:h-9 sm:px-3! sm:*:data-[slot=icon]:size-4!",
                            clean
                                ? "bg-emerald-500/10 text-emerald-700 ring-emerald-600/20 dark:text-emerald-300 dark:ring-emerald-400/25"
                                : "bg-amber-500/10 text-amber-700 ring-amber-600/20 dark:text-amber-300 dark:ring-amber-400/25",
                        )}
                    >
                        {clean ? (
                            <CheckCircleIcon className={"size-3.5"} />
                        ) : (
                            <ExclamationTriangleIcon className={"size-3.5"} />
                        )}
                        <span className={"max-sm:sr-only"}>
                            {clean ? t("label.legal") : t("label.remarks", { count: remarks })}
                        </span>
                    </DropdownButton>
                    <DropdownMenu anchor={"bottom end"} className={"min-w-[min(18rem,calc(100vw-2rem))]"}>
                        <DropdownSection>
                            <DropdownHeading>{labels.format(format)}</DropdownHeading>
                            {formatViolations.length === 0 && legality.slots.size === 0 ? (
                                <DropdownItem>
                                    <CheckCircleIcon />
                                    <DropdownLabel>{t("label.legal")}</DropdownLabel>
                                </DropdownItem>
                            ) : (
                                <>
                                    {formatViolations.map((violation) => (
                                        <DropdownItem key={violation.kind}>
                                            <ExclamationTriangleIcon />
                                            <DropdownLabel>{deckViolationLabel(t, violation)}</DropdownLabel>
                                        </DropdownItem>
                                    ))}
                                    {legality.slots.size > 0 && (
                                        <DropdownItem
                                            onClick={() =>
                                                onFocus({
                                                    label: t("label.cards-with-remarks", {
                                                        count: legality.slots.size,
                                                    }),
                                                    names: [],
                                                    uuids: [...legality.slots.keys()],
                                                })
                                            }
                                        >
                                            <ExclamationTriangleIcon />
                                            <DropdownLabel>
                                                {t("label.cards-with-remarks", { count: legality.slots.size })}
                                            </DropdownLabel>
                                        </DropdownItem>
                                    )}
                                </>
                            )}
                        </DropdownSection>

                        {/* What the table agreed to, stated rather than
                                silenced. These are not faults — the chip above
                                counts remarks and this section is not one, which is
                                why a fully covered deck still reads as legal. */}
                        {legality.houseRules.length > 0 && (
                            <DropdownSection>
                                <DropdownHeading>{t("label.house-rules")}</DropdownHeading>
                                {legality.houseRules.map((rule) => (
                                    <DropdownItem
                                        key={rule.kind}
                                        disabled={!("cards" in rule)}
                                        // Branched once: the closure captures the
                                        // narrowed type, so no guard has to restate
                                        // the `disabled` condition inside.
                                        onClick={
                                            "cards" in rule
                                                ? () =>
                                                      onFocus({
                                                          label: labels.houseRule(rule),
                                                          names: rule.cards,
                                                          uuids: [],
                                                      })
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

                <span className={"ml-auto flex shrink-0 items-center sm:gap-2"}>
                    {onUndo !== undefined && (
                        <button
                            type={"button"}
                            onClick={onUndo}
                            disabled={!canUndo}
                            aria-label={tg("button.undo")}
                            title={tg("button.undo")}
                            className={STEP_BUTTON}
                        >
                            <ArrowUturnLeftIcon className={"size-5"} />
                        </button>
                    )}
                    {onRedo !== undefined && (
                        <button
                            type={"button"}
                            onClick={onRedo}
                            disabled={!canRedo}
                            aria-label={tg("button.redo")}
                            title={tg("button.redo")}
                            className={STEP_BUTTON}
                        >
                            <ArrowUturnRightIcon className={"size-5"} />
                        </button>
                    )}
                    <button
                        type={"button"}
                        onClick={onOpenSearch}
                        aria-label={t("label.search-cards")}
                        title={t("label.search-cards")}
                        className={clsx(
                            "shrink-0 rounded-(--radius-control) p-1.5 transition hover:bg-lime-400/15 hover:text-lime-700 dark:hover:bg-lime-400/15 dark:hover:text-lime-300",
                            searchOpen
                                ? "text-(--color-brand-600) dark:text-(--color-brand-300)"
                                : "text-zinc-500 dark:text-zinc-400",
                        )}
                    >
                        <MagnifyingGlassIcon className={"size-5"} />
                    </button>
                    {onManageTags !== undefined && (
                        <button
                            type={"button"}
                            onClick={onManageTags}
                            aria-label={tg("button.manage-tags")}
                            title={tg("button.manage-tags")}
                            className={
                                "shrink-0 rounded-(--radius-control) p-1.5 text-zinc-500 transition hover:bg-lime-400/15 hover:text-lime-700 dark:text-zinc-400 dark:hover:bg-lime-400/15 dark:hover:text-lime-300"
                            }
                        >
                            <TagIcon className={"size-5"} />
                        </button>
                    )}
                </span>

                <span className={"ml-auto flex basis-full items-center justify-end gap-2 sm:basis-auto"}>
                    <DeckViewControls
                        view={view}
                        grouping={grouping}
                        sort={sort}
                        size={size}
                        onChangeView={onChangeView}
                        onChangeSize={onChangeSize}
                        onChangeGrouping={onChangeGrouping}
                        onChangeSort={onChangeSort}
                        physical={physical}
                        onChangePhysical={onChangePhysical}
                    />
                    <PrimaryButton onClick={onAdd} className={"max-sm:flex-1"}>
                        <PlusIcon />
                        <span className={"max-sm:sr-only"}>{t("button.add-cards")}</span>
                    </PrimaryButton>
                </span>
            </div>

            {/* A clicked remark filters the deck down to its cards, and the
                chip is where that state lives on screen: without it, a deck
                showing three cards looks like a deck holding three cards. */}
            {focus !== null && (
                <div className={"flex items-center gap-2"}>
                    <span
                        className={
                            "flex min-w-0 items-center gap-1.5 rounded-(--radius-pill) bg-(--color-brand-500)/10 px-2.5 py-1 text-xs font-medium text-(--color-brand-700) ring-1 ring-(--color-brand-600)/20 dark:text-(--color-brand-300) dark:ring-(--color-brand-400)/25"
                        }
                    >
                        <FunnelIcon className={"size-4 shrink-0"} />
                        <span className={"truncate"}>{focus.label}</span>
                    </span>
                    <button
                        type={"button"}
                        onClick={onClearFocus}
                        aria-label={t("button.clear-card-filter")}
                        title={t("button.clear-card-filter")}
                        className={
                            "shrink-0 rounded-(--radius-control) p-1 text-zinc-500 transition hover:bg-lime-400/15 hover:text-lime-700 dark:text-zinc-400 dark:hover:bg-lime-400/15 dark:hover:text-lime-300 pointer-coarse:p-3"
                        }
                    >
                        <XMarkIcon className={"size-4"} />
                    </button>
                </div>
            )}

            {searchOpen && (
                <div className={"flex items-center gap-2"}>
                    <InputGroup className={"min-w-0 flex-1"}>
                        <MagnifyingGlassIcon />
                        <Input
                            ref={searchRef}
                            type={"search"}
                            autoFocus={true}
                            value={searchQuery}
                            aria-label={t("label.search-cards")}
                            placeholder={t("label.search-cards")}
                            onChange={(event) => onChangeSearch(event.target.value)}
                            onKeyDown={(event) => {
                                if (event.key !== "Escape") return;
                                event.preventDefault();
                                onCloseSearch();
                            }}
                        />
                    </InputGroup>
                    <button
                        type={"button"}
                        onClick={onCloseSearch}
                        aria-label={t("button.close-search")}
                        title={t("button.close-search")}
                        className={
                            "shrink-0 rounded-(--radius-control) p-1.5 text-zinc-500 transition hover:bg-lime-400/15 hover:text-lime-700 dark:text-zinc-400 dark:hover:bg-lime-400/15 dark:hover:text-lime-300 pointer-coarse:p-2.5"
                        }
                    >
                        <XMarkIcon className={"size-5"} />
                    </button>
                </div>
            )}
        </div>
    );
}

/**
 * What is wrong with the deck as a whole, in a few words
 *
 * @param t the deck namespace's translate function
 * @param violation the remark
 *
 * @returns the label
 */
export function deckViolationLabel(t: Translate, violation: DeckViolation): string {
    switch (violation.kind) {
        case "deck-size":
            return violation.exact
                ? t("label.violation-size-exact", { have: violation.have, want: violation.want })
                : t("label.violation-size-least", { have: violation.have, want: violation.want });
        case "commander-count":
            return t("label.violation-commander", { have: violation.have, min: violation.min, max: violation.max });
        case "game-changers":
            return t("label.violation-game-changers", { have: violation.have, allowed: violation.allowed });
        case "fast-mana":
            return t("label.violation-fast-mana", {
                count: violation.cards.length,
                allowed: violation.allowed,
                cards: violation.cards.join(", "),
            });
        // The cards are named rather than counted: which ones they are is the
        // whole of the decision the reader has to make about them.
        case "mass-land-denial":
            return t("label.violation-mass-land-denial", {
                count: violation.cards.length,
                cards: violation.cards.join(", "),
            });
        // Named rather than counted for the same reason, and the chain is said
        // out loud: the cards are legal in the bracket, taking two turns in a
        // row is not, so a list of names alone would not explain itself.
        case "extra-turns":
            return t(violation.chains ? "label.violation-extra-turns-chain" : "label.violation-extra-turns", {
                count: violation.cards.length,
                cards: violation.cards.join(", "),
            });
        case "combos":
            return t("label.violation-combos", {
                count: violation.combos.length,
                cards: violation.combos.map((combo) => combo.join(" + ")).join(", "),
            });
        case "sideboard-size":
            return t("label.violation-sideboard", { have: violation.have, allowed: violation.allowed });
        // Both commanders are legal apart, so the remark has to name the pair.
        case "banned-pairing":
            return t("label.violation-banned-pairing", { cards: violation.cards.join(" + ") });
    }
}
