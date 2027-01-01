import {
    ArrowUturnLeftIcon,
    ArrowUturnRightIcon,
    MagnifyingGlassIcon,
    PlusIcon,
    TagIcon,
    XMarkIcon,
} from "@heroicons/react/20/solid";
import clsx from "clsx";
import { Input, InputGroup, Strong, Text } from "components";
import type { ComponentType, Ref } from "react";
import { useTranslation } from "react-i18next";
import { DeckBracketMenu } from "src/components/deck-bracket-menu";
import { ManaCost } from "src/components/mana-cost";
import { PrimaryButton } from "src/components/primary-button";
import { DeckArrange } from "src/components/workspace/deck/deck-arrange";
import type { DeckArrangeProps } from "src/components/workspace/deck/deck-arrange";
import { DeckLegalityMenu } from "src/components/workspace/deck/deck-legality-menu";
import type { DeckActions } from "src/components/workspace/deck/use-deck-actions";
import type { DeckReading } from "src/components/workspace/deck/use-deck-reading";
import { FilterChip } from "src/components/workspace/filter-chip";
import { TagFilterChip } from "src/components/workspace/tags/tag-filter-chip";
import type { TagFiltering } from "src/components/workspace/tags/use-tag-filter";
import type { CardFocus } from "src/utils/card-focus";
import type { OpenDeck } from "src/workspace/deck/deck-store";

/** The search within the deck */
export type DeckSearch = {
    /** Whether its field shows */
    open: boolean;
    /** The part of a name that is searched */
    query: string;
    /** The field */
    field: Ref<HTMLInputElement>;
    /** Opens it and puts the next keystroke into it */
    onOpen: () => void;
    /** Changes what is searched */
    onChange: (query: string) => void;
    /** Closes it and shows every card again */
    onClose: () => void;
};

/** The properties for {@link DeckBar} */
export type DeckBarProps = {
    /** The deck */
    open: OpenDeck;
    /** The deck read against its format */
    reading: DeckReading;
    /** The changes the reader may make, `null` for none */
    actions: DeckActions | null;
    /** How the cards are laid out */
    arrange: DeckArrangeProps;
    /** The search within the deck */
    search: DeckSearch;
    /** The remark whose cards show, `null` for all */
    focus: CardFocus | null;
    /** Narrows the Tab to the cards of a remark, `null` shows all again */
    onFocus: (focus: CardFocus | null) => void;
    /** The tags whose cards show, in all Tabs of the deck */
    filtering: TagFiltering;
    /** Opens the card search */
    onAdd: () => void;
    /** Opens the house rules */
    onEditRuleZero: () => void;
    /** Opens the tag manager */
    onManageTags: () => void;
    /** The bar itself, to measure its height */
    ref?: Ref<HTMLDivElement>;
};

/** The properties for {@link IconButton} */
type IconButtonProps = {
    /** What it does */
    label: string;
    /** Its mark */
    icon: ComponentType<{ className?: string }>;
    /** Called when it is pressed */
    onClick: () => void;
    /** Whether it can be pressed */
    disabled?: boolean;
    /** Whether what it opens shows */
    lit?: boolean;
    /** Additional CSS classes */
    className?: string;
};

/**
 * One of the quiet buttons of the bar
 *
 * @returns the button
 */
function IconButton({ label, icon: Icon, onClick, disabled, lit = false, className }: IconButtonProps) {
    return (
        <button
            type={"button"}
            onClick={onClick}
            disabled={disabled}
            aria-label={label}
            title={label}
            className={clsx(
                "shrink-0 rounded-(--radius-control) p-1 transition hover:bg-lime-400/15 hover:text-lime-700 disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-zinc-500 @sm:p-1.5 dark:hover:text-lime-300 dark:disabled:hover:text-zinc-400",
                lit ? "text-(--color-brand-600) dark:text-(--color-brand-300)" : "text-zinc-500 dark:text-zinc-400",
                className,
            )}
        >
            <Icon className={"size-5"} />
        </button>
    );
}

/**
 * The bar of a cards Tab, which stays in sight: where the deck stands, the ways to change it, and
 * how its cards are laid out. A reader who may not edit gets the count, the search and the layout.
 *
 * @returns the bar, sized by the Tab
 */
export function DeckBar({
    open,
    reading,
    actions,
    arrange,
    search,
    focus,
    onFocus,
    filtering,
    onAdd,
    onEditRuleZero,
    onManageTags,
    ref,
}: DeckBarProps) {
    const [t] = useTranslation("deck");
    const [tg] = useTranslation();
    const { legality, target } = reading;
    const colors = legality.allowedColors.map((color) => `{${color}}`).join("");

    return (
        <div
            ref={ref}
            data-deck-bar={true}
            className={
                "sticky top-0 z-20 flex flex-col gap-2 border-y border-zinc-950/10 bg-zinc-200/90 px-3 py-2 backdrop-blur-xl @xl:px-4 dark:border-white/10 dark:bg-zinc-800/90"
            }
        >
            <div className={"flex flex-wrap items-center gap-x-1.5 gap-y-2 @sm:gap-x-2"}>
                <span className={"flex shrink-0 flex-col items-start"}>
                    <span className={"flex items-baseline gap-0.5 px-0.5 leading-none"} data-deck-count={true}>
                        <Strong className={"text-sm/4 tabular-nums"}>{legality.cards}</Strong>
                        {target !== null && <Text className={"text-xs/4!"}>{`/ ${target}`}</Text>}
                    </span>
                    {actions !== null && (
                        <button
                            type={"button"}
                            onClick={onEditRuleZero}
                            aria-label={t("label.colors")}
                            title={t("label.colors")}
                            className={"rounded-(--radius-control) px-0.5 py-0.5 hover:bg-lime-400/15"}
                        >
                            <ManaCost symbolClassName={"size-3.5"} value={colors === "" ? "{C}" : colors} />
                        </button>
                    )}
                </span>

                {actions !== null && (
                    <>
                        <DeckBracketMenu
                            brackets={reading.brackets}
                            bracket={open.deck.bracket ?? null}
                            counts={legality}
                            onChange={(bracket) => actions.setBracket(bracket)}
                            onFocus={onFocus}
                            brief={true}
                            className={
                                "h-8 shrink-0 items-center! px-1.5! py-0! text-xs/4! *:data-[slot=icon]:my-0! *:data-[slot=icon]:size-3.5!"
                            }
                        />
                        <DeckLegalityMenu legality={legality} format={open.deck.format} onFocus={onFocus} />
                    </>
                )}

                <span className={"ml-auto flex shrink-0 items-center @xl:gap-1"}>
                    {actions?.undo !== undefined && (
                        <IconButton
                            label={tg("button.undo")}
                            icon={ArrowUturnLeftIcon}
                            onClick={actions.undo}
                            disabled={!open.canUndo}
                        />
                    )}
                    {actions?.redo !== undefined && (
                        <IconButton
                            label={tg("button.redo")}
                            icon={ArrowUturnRightIcon}
                            onClick={actions.redo}
                            disabled={!open.canRedo}
                        />
                    )}
                    <IconButton
                        label={t("label.search-cards")}
                        icon={MagnifyingGlassIcon}
                        onClick={search.onOpen}
                        lit={search.open}
                    />
                    {actions !== null && (
                        <IconButton
                            label={tg("button.manage-tags")}
                            icon={TagIcon}
                            onClick={onManageTags}
                            className={clsx(open.tags.length > 0 && "@max-sm:hidden")}
                        />
                    )}
                </span>

                <span className={"flex basis-full items-center justify-between gap-2 @5xl:basis-auto @5xl:justify-end"}>
                    <DeckArrange {...arrange} />
                    {actions !== null && (
                        <PrimaryButton onClick={onAdd} className={"shrink-0"} aria-label={t("button.add-cards")}>
                            <PlusIcon />
                            <span className={"@max-xl:sr-only"}>{t("button.add-cards")}</span>
                        </PrimaryButton>
                    )}
                </span>
            </div>

            {(focus !== null || filtering.chosen.length > 0) && (
                <div className={"flex flex-wrap items-center gap-2"}>
                    {focus !== null && (
                        <FilterChip clearLabel={t("button.clear-card-filter")} onClear={() => onFocus(null)}>
                            <span className={"truncate"}>{focus.label}</span>
                        </FilterChip>
                    )}
                    <TagFilterChip filtering={filtering} tags={open.tags} />
                </div>
            )}

            {search.open && (
                <div className={"flex items-center gap-2"}>
                    <InputGroup className={"min-w-0 flex-1"}>
                        <MagnifyingGlassIcon />
                        <Input
                            ref={search.field}
                            type={"search"}
                            value={search.query}
                            aria-label={t("label.search-cards")}
                            placeholder={t("label.search-cards")}
                            onChange={(event) => search.onChange(event.target.value)}
                            onKeyDown={(event) => {
                                if (event.key !== "Escape") return;
                                event.preventDefault();
                                search.onClose();
                            }}
                        />
                    </InputGroup>
                    <IconButton label={t("button.close-search")} icon={XMarkIcon} onClick={search.onClose} />
                </div>
            )}
        </div>
    );
}
