import { TrashIcon } from "@heroicons/react/20/solid";
import clsx from "clsx";
import { Badge, StackedListFlexRow, Strong, Text } from "components";
import { useTranslation } from "react-i18next";
import type { DeckCardResponse } from "src/api/generated";
import { FoilMark } from "src/components/card-attribute-badge";
import { CardFlipButton } from "src/components/card-flip-button";
import { CardThumbnail } from "src/components/card-thumbnail";
import { CardmarketLink } from "src/components/cardmarket-link";
import { CONTEXT_MENU_TARGET } from "src/components/context-menu";
import { useDeckLabels } from "src/components/deck-labels";
import { DeckLineDeviation } from "src/components/deck-line-deviation";
import { DeckTagBadge, DeckTagPicker } from "src/components/deck-tag-picker";
import { GameChangerMarker } from "src/components/game-changer-marker";
import { ManaCost } from "src/components/mana-cost";
import { cardRow, QuantityStepper, RemarkMark } from "src/components/workspace/deck/deck-entry-parts";
import type { CardContext } from "src/components/workspace/deck/deck-groups";
import { useLineDeviation } from "src/context/deck-deviation-context";
import { artworkOf } from "src/utils/card-artwork";
import { isAllProxies } from "src/utils/deck-deviation";
import { finishOf, priceOf } from "src/utils/deck-foil";
import { tagsOn } from "src/utils/deck-tags";
import { formatCurrency } from "src/utils/format";
import { usePreloadImage } from "src/utils/use-preload-image";

/** The properties for {@link DeckEntryRow} */
export type DeckEntryRowProps = {
    /** The Deck entry */
    card: DeckCardResponse;
    /** The deck around it */
    context: CardContext;
};

/**
 * One card of the list layout: a small picture, what it is and its tags
 *
 * @returns the row, sized by the Tab
 */
export function DeckEntryRow({ card, context }: DeckEntryRowProps) {
    const [t] = useTranslation("deck");
    const labels = useDeckLabels();
    const { tags, violations, onInspect, onChangeQuantity, onDelete, onToggleTag, onManageTags } = context;
    const printing = card.card ?? null;
    const name = printing?.name ?? t("label.unknown-printing");
    const price = priceOf(card);
    const finish = finishOf(card);
    const line = useLineDeviation(card.uuid);
    const back = artworkOf(printing, "back");
    usePreloadImage(back.image);
    const showBack = back.image !== null && context.isFlipped(card);
    const artwork = showBack ? back : artworkOf(printing, "front");

    return (
        <StackedListFlexRow
            className={clsx(
                "gap-x-3 gap-y-1 rounded-lg px-1! py-2! transition focus-within:bg-(--color-brand-500)/5 hover:bg-(--color-brand-500)/5",
                CONTEXT_MENU_TARGET,
            )}
            {...cardRow(card, context)}
        >
            <span className={"relative shrink-0"}>
                <button
                    type={"button"}
                    aria-label={t("accessibility.inspect-card", { name })}
                    onClick={() => onInspect(card)}
                    className={"block transition hover:opacity-80"}
                >
                    <CardThumbnail
                        name={printing?.name ?? ""}
                        image={artwork.image}
                        thumbnail={artwork.thumbnail}
                        sizes={"70px"}
                        finish={finish}
                        className={"h-16 rounded-md @xl:h-24 @xl:rounded-lg"}
                        muted={isAllProxies(line)}
                    />
                </button>
            </span>

            <div className={"flex min-w-0 flex-1 flex-col gap-1"}>
                <button type={"button"} onClick={() => onInspect(card)} className={"min-w-0 text-left"}>
                    <Strong className={"flex min-w-0 items-center gap-2"}>
                        <span className={"truncate hover:text-(--color-accent) hover:underline"}>{name}</span>
                        {printing !== null && printing.mana_cost !== "" && (
                            <ManaCost value={printing.mana_cost} className={"shrink-0 @max-md:hidden"} />
                        )}
                    </Strong>
                </button>
                {printing !== null && (
                    <Text className={"truncate text-xs/4!"}>
                        <span className={"@max-xl:hidden"}>{`${printing.set_name} · `}</span>
                        {`${printing.set_code} #${printing.collector_number}`}
                    </Text>
                )}
                <div className={"flex flex-wrap items-center gap-1.5"}>
                    {card.zone !== "Main" && <Badge color={"zinc"}>{labels.zone(card.zone)}</Badge>}
                    {printing !== null && printing.mana_cost !== "" && (
                        <ManaCost value={printing.mana_cost} className={"@md:hidden"} />
                    )}
                    <FoilMark finish={finish} />
                    {tagsOn(card, tags).map((tag) => (
                        <DeckTagBadge key={tag.uuid} tag={tag} />
                    ))}
                    {onToggleTag !== undefined && (
                        <DeckTagPicker
                            tags={tags}
                            assigned={card.tags}
                            onToggle={(tag, on) => onToggleTag(card, tag, on)}
                            onManage={onManageTags}
                        />
                    )}
                    {printing?.game_changer === true && <GameChangerMarker short />}
                    {price !== null && <Badge color={"green"}>{formatCurrency((price * card.quantity) / 100)}</Badge>}
                    <RemarkMark card={card} violations={violations} />
                    <DeckLineDeviation entry={card.uuid} />
                    <CardmarketLink card={printing} finish={finish} />
                    {back.image !== null && (
                        <CardFlipButton flipped={showBack} overlay={false} onFlip={() => context.onFlip(card)} />
                    )}
                </div>
            </div>

            <span className={"flex shrink-0 items-center gap-1"}>
                <QuantityStepper card={card} onChange={onChangeQuantity} />
                {onDelete !== undefined && (
                    <button
                        type={"button"}
                        aria-label={t("accessibility.remove-card")}
                        onClick={() => onDelete(card)}
                        className={
                            "rounded-(--radius-control) p-1 text-zinc-500 transition hover:bg-red-500/15 hover:text-red-700 @max-md:hidden dark:text-zinc-400 dark:hover:text-red-300"
                        }
                    >
                        <TrashIcon className={"size-4"} />
                    </button>
                )}
            </span>
        </StackedListFlexRow>
    );
}
