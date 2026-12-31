import { TrashIcon } from "@heroicons/react/20/solid";
import clsx from "clsx";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, Text } from "components";
import { useTranslation } from "react-i18next";
import type { DeckCardResponse } from "src/api/generated";
import { FoilMark } from "src/components/card-attribute-badge";
import { CardFlipButton } from "src/components/card-flip-button";
import { CardmarketLink } from "src/components/cardmarket-link";
import { CONTEXT_MENU_TARGET } from "src/components/context-menu";
import { DeckLineDeviation } from "src/components/deck-line-deviation";
import { DeckTagBadge, DeckTagDots, DeckTagPicker } from "src/components/deck-tag-picker";
import { ManaCost } from "src/components/mana-cost";
import { cardRow, QuantityStepper, RemarkMark } from "src/components/workspace/deck/deck-entry-parts";
import type { CardContext } from "src/components/workspace/deck/deck-groups";
import { artworkOf, hasBack } from "src/utils/card-artwork";
import { finishOf, priceOf } from "src/utils/deck-foil";
import { tagsOn } from "src/utils/deck-tags";
import { formatCurrency } from "src/utils/format";
import { usePreloadImages } from "src/utils/use-preload-image";

/** The properties for {@link DeckEntryTable} */
export type DeckEntryTableProps = {
    /** The Deck entries of one group */
    cards: Array<DeckCardResponse>;
    /** The deck around them */
    context: CardContext;
};

/**
 * One group of the table layout. A narrow Tab leaves out the columns it has no room for: first the
 * links, then the names of the tags, then value and mana cost.
 *
 * @returns the table, sized by the Tab
 */
export function DeckEntryTable({ cards, context }: DeckEntryTableProps) {
    const [t] = useTranslation("deck");
    const { tags, violations, onInspect, onChangeQuantity, onDelete, onToggleTag, onManageTags } = context;
    usePreloadImages(cards.map((card) => artworkOf(card.card, "back").image));

    return (
        <Table dense={true} striped={true} className={"[--gutter:0px] [&_table]:w-full [&_table]:table-fixed"}>
            <TableHead>
                <TableRow>
                    <TableHeader>{t("label.name")}</TableHeader>
                    <TableHeader className={"w-28 @max-lg:hidden"}>{t("label.mana-cost")}</TableHeader>
                    <TableHeader className={"w-14 @3xl:w-56"}>{t("label.tags")}</TableHeader>
                    <TableHeader className={"w-22 text-right"}>{t("label.quantity")}</TableHeader>
                    <TableHeader className={"w-22 text-right @max-lg:hidden"}>{t("label.value")}</TableHeader>
                    <TableHeader className={"w-20 @max-3xl:hidden"} />
                </TableRow>
            </TableHead>
            <TableBody>
                {cards.map((card) => {
                    const printing = card.card ?? null;
                    const price = priceOf(card);
                    const onCard = tagsOn(card, tags);
                    return (
                        <TableRow
                            key={card.uuid}
                            className={clsx(
                                "transition focus-within:bg-(--color-brand-500)/5 hover:bg-(--color-brand-500)/5",
                                CONTEXT_MENU_TARGET,
                            )}
                            {...cardRow(card, context)}
                        >
                            <TableCell>
                                <span className={"flex min-w-0 items-center gap-1.5"}>
                                    <button
                                        type={"button"}
                                        onClick={() => onInspect(card)}
                                        className={
                                            "min-w-0 truncate text-left font-medium hover:text-(--color-accent) hover:underline"
                                        }
                                    >
                                        {printing?.name ?? t("label.unknown-printing")}
                                    </button>
                                    <FoilMark finish={finishOf(card)} />
                                    <RemarkMark card={card} violations={violations} />
                                    <DeckLineDeviation entry={card.uuid} />
                                    {hasBack(printing) && (
                                        <CardFlipButton
                                            flipped={context.isFlipped(card)}
                                            overlay={false}
                                            onFlip={() => context.onFlip(card)}
                                        />
                                    )}
                                </span>
                                {printing !== null && (
                                    <Text
                                        className={"truncate text-xs/4!"}
                                    >{`${printing.set_code} #${printing.collector_number}`}</Text>
                                )}
                            </TableCell>
                            <TableCell className={"@max-lg:hidden"}>
                                {printing !== null && printing.mana_cost !== "" && (
                                    <ManaCost value={printing.mana_cost} />
                                )}
                            </TableCell>
                            <TableCell>
                                <span className={"flex flex-wrap items-center gap-1 @max-3xl:hidden"}>
                                    {onCard.map((tag) => (
                                        <DeckTagBadge key={tag.uuid} tag={tag} />
                                    ))}
                                </span>
                                {onToggleTag === undefined ? (
                                    <span className={"@3xl:hidden"}>
                                        <DeckTagDots tags={onCard} />
                                    </span>
                                ) : (
                                    <span className={clsx(onCard.length > 0 && "@3xl:hidden")}>
                                        <DeckTagPicker
                                            tags={tags}
                                            assigned={card.tags}
                                            onToggle={(tag, on) => onToggleTag(card, tag, on)}
                                            onManage={onManageTags}
                                        >
                                            {onCard.length > 0 ? <DeckTagDots tags={onCard} /> : undefined}
                                        </DeckTagPicker>
                                    </span>
                                )}
                            </TableCell>
                            <TableCell className={"text-right"}>
                                <QuantityStepper card={card} onChange={onChangeQuantity} />
                            </TableCell>
                            <TableCell className={"text-right font-medium @max-lg:hidden"}>
                                {price !== null && formatCurrency((price * card.quantity) / 100)}
                            </TableCell>
                            <TableCell className={"@max-3xl:hidden"}>
                                <span className={"flex items-center justify-end gap-1"}>
                                    <CardmarketLink card={printing} finish={finishOf(card)} />
                                    {onDelete !== undefined && (
                                        <button
                                            type={"button"}
                                            aria-label={t("accessibility.remove-card")}
                                            onClick={() => onDelete(card)}
                                            className={
                                                "rounded-(--radius-control) p-1 text-zinc-500 transition hover:bg-red-500/15 hover:text-red-700 dark:text-zinc-400 dark:hover:text-red-300"
                                            }
                                        >
                                            <TrashIcon className={"size-4"} />
                                        </button>
                                    )}
                                </span>
                            </TableCell>
                        </TableRow>
                    );
                })}
            </TableBody>
        </Table>
    );
}
