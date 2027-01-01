import clsx from "clsx";
import { Badge, Strong, Text } from "components";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import type { CardFinish, DeckTagResponse } from "src/api/generated";
import { FoilMark } from "src/components/card-attribute-badge";
import { CardThumbnail } from "src/components/card-thumbnail";
import { cardDragSource } from "src/components/workspace/card-drag-source";
import { TabScroll } from "src/components/workspace/tab-scroll";
import { TagMarkers } from "src/components/workspace/tags/tag-markers";
import { useEntryTouch } from "src/components/workspace/use-entry-touch";
import { usePickCard, usePickedCard } from "src/context/workspace-context";
import { artworkOf } from "src/utils/card-artwork";
import type { ScannedCard } from "src/utils/card-artwork";
import { pointerCard } from "src/utils/use-pointer-card";
import type { HeldCard } from "src/workspace/card-drop";
import type { SubjectRef } from "src/workspace/subjects";

/** A card in the column of a tag: a Deck entry or a stack */
export type TaggedCard = {
    /** The Deck entry or stack */
    uuid: string;
    /** Scryfall's id of the printing */
    printing: string;
    /** What the catalog knows about it, `null` where it knows nothing */
    card: (ScannedCard & { name: string; set_code: string; collector_number: string }) | null;
    /** How many copies there are */
    quantity: number;
    /** Their finish */
    finish: CardFinish;
    /** The uuids of its tags */
    tags: Array<string>;
    /** What tells it from other copies of the card, besides the printing */
    note?: string;
};

/** The properties for {@link TagCards} */
export type TagCardsProps = {
    /** The deck or collection */
    subject: SubjectRef;
    /** What the Tab remembers the scroll position of the column under */
    name: string;
    /** The cards, in the order they are listed */
    cards: Array<TaggedCard>;
    /** Every tag of the deck or collection */
    tags: Array<DeckTagResponse>;
    /** The tag of the column, which the cards do not name again */
    tag: string;
    /** A card on its way out of the column, `null` where it is gone */
    heldOf: (uuid: string) => HeldCard | null;
    /** What stands below the cards, whichever of them show */
    foot?: ReactNode;
};

/**
 * The cards of one tag below each other, with the other tags on them. They can be dragged away, and
 * a click picks one, which leaves the Tab in front.
 *
 * @returns the cards, which fill the column and scroll by themselves
 */
export function TagCards({ subject, name, cards, tags, tag, heldOf, foot }: TagCardsProps) {
    const [tg] = useTranslation();
    const pick = usePickCard();
    const picked = usePickedCard()?.entry;
    const touch = useEntryTouch(subject, (uuid) => cards.find((card) => card.uuid === uuid) ?? null);
    return (
        <>
            <TabScroll name={`column:${name}`} className={"flex-1"}>
                {cards.length === 0 ? (
                    <Text className={"px-2 py-3 text-xs/5!"}>{tg("label.tag-without-cards")}</Text>
                ) : (
                    <ul {...cardDragSource(heldOf)} {...touch.handlers} className={"flex flex-col gap-0.5 py-1"}>
                        {cards.map((card) => (
                            <TagCard
                                key={card.uuid}
                                card={card}
                                picked={card.uuid === picked}
                                onPick={() =>
                                    pick({ printing: card.printing, name: card.card?.name ?? null, entry: card.uuid })
                                }
                                others={tags.filter(({ uuid }) => uuid !== tag && card.tags.includes(uuid))}
                            />
                        ))}
                    </ul>
                )}
            </TabScroll>
            {foot}
        </>
    );
}

/** The properties for {@link TagCard} */
type TagCardProps = {
    /** The card */
    card: TaggedCard;
    /** Its tags besides that of the column */
    others: Array<DeckTagResponse>;
    /** Whether the Tabs that show the picked card show it */
    picked: boolean;
    /** Picks it */
    onPick: () => void;
};

/**
 * One card in the column of a tag
 *
 * @returns the list item
 */
function TagCard({ card: { uuid, card, quantity, finish, note }, others, picked, onPick }: TagCardProps) {
    const [tg] = useTranslation();
    const name = card?.name ?? tg("label.unknown-printing");
    const artwork = artworkOf(card, "front");
    return (
        <li
            {...pointerCard(uuid)}
            className={clsx(
                "relative flex cursor-grab items-center gap-2 rounded-(--radius-control) p-1 transition focus-within:ring-2 focus-within:ring-(--color-brand-500)",
                picked ? "bg-(--color-brand-500)/10" : "hover:bg-zinc-950/5 dark:hover:bg-white/5",
            )}
        >
            <CardThumbnail
                name={""}
                image={artwork.image}
                thumbnail={artwork.thumbnail}
                sizes={"32px"}
                finish={finish}
                compact={true}
                className={"h-11 shrink-0 rounded-sm"}
            />
            <div className={"flex min-w-0 flex-1 flex-col"}>
                <Strong className={"truncate text-xs/5!"} title={name}>
                    {name}
                </Strong>
                <span className={"flex min-w-0 items-center gap-1 text-[11px]/4 text-zinc-500 dark:text-zinc-400"}>
                    <span className={"truncate"}>
                        {[card && `${card.set_code} #${card.collector_number}`, note].filter(Boolean).join(" · ")}
                    </span>
                    <FoilMark finish={finish} className={"size-3!"} />
                </span>
            </div>
            <TagMarkers tags={others} title={others.map((tag) => tag.name).join(", ")} />
            {quantity > 1 && <Badge color={"zinc"}>{`×${quantity}`}</Badge>}
            <button
                type={"button"}
                aria-label={tg("accessibility.inspect-card", { name })}
                aria-pressed={picked}
                onClick={onPick}
                className={"absolute inset-0 cursor-grab focus:outline-none"}
            />
        </li>
    );
}
