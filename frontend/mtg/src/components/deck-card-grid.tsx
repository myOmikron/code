import {
    ChevronDownIcon,
    ExclamationTriangleIcon,
    MinusIcon,
    PlusIcon,
    InboxStackIcon,
    StarIcon,
    TagIcon,
    TrashIcon,
} from "@heroicons/react/20/solid";
import clsx from "clsx";
import { Strong } from "components";
import type { CSSProperties, ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { CONTEXT_MENU_TARGET, contextMenuTrigger } from "src/components/context-menu";
import type { DeckCardResponse, DeckTagResponse, DeckZone } from "src/api/generated";
import { CardFlipButton } from "src/components/card-flip-button";
import { FoilMark } from "src/components/card-attribute-badge";
import { CardThumbnail } from "src/components/card-thumbnail";
import { violationLabel } from "src/components/deck-card-row";
import { useDeckLabels } from "src/components/deck-labels";
import { DeckLineDeviation } from "src/components/deck-line-deviation";
import { DeckTagDots, DeckTagPicker } from "src/components/deck-tag-picker";
import { useLineDeviation } from "src/context/deck-deviation-context";
import { isAllProxies, lineMarks } from "src/utils/deck-deviation";
import { ManaCost } from "src/components/mana-cost";
import type { DeckTileSize } from "src/components/deck-view-controls";
import { GameChangerMarker } from "src/components/game-changer-marker";
import { usePreloadImage } from "src/utils/use-preload-image";
import { artworkOf } from "src/utils/card-artwork";
import { isMaybeGroup } from "src/utils/deck-grouping";
import type { DeckGroup, DeckGrouping } from "src/utils/deck-grouping";
import type { SlotViolation } from "src/utils/deck-rules";
import { finishOf } from "src/utils/deck-foil";
import { tagsOn } from "src/utils/deck-tags";
import { pointerCard } from "src/utils/use-pointer-card";

/**
 * How many cards stand side by side, per step of the size slider.
 *
 * The slider sets a count rather than a width: what a reader wants from it is
 * how many cards a row holds, and the width follows from the screen. A phone
 * ignores the count and shows two of the smallest step, one of anything else.
 */
export const ACROSS: Record<DeckTileSize, number> = {
    "3xs": 12,
    xxs: 10,
    xs: 8,
    s: 6,
    m: 5,
    l: 4,
    xl: 3,
};

/**
 * The grid a row is laid out with, per step
 *
 * Spelled out because Tailwind reads the class names out of the source; a
 * width put together at runtime is never generated. The count itself arrives
 * as a custom property, which Tailwind passes through untouched.
 */
export const COLUMNS: Record<DeckTileSize, string> = {
    "3xs": "grid-cols-2 gap-2 sm:grid-cols-[repeat(var(--cards),minmax(0,1fr))]",
    xxs: "grid-cols-2 gap-2 sm:grid-cols-[repeat(var(--cards),minmax(0,1fr))]",
    xs: "grid-cols-2 gap-2 sm:grid-cols-[repeat(var(--cards),minmax(0,1fr))] sm:gap-3",
    s: "grid-cols-1 gap-3 sm:grid-cols-[repeat(var(--cards),minmax(0,1fr))]",
    m: "grid-cols-1 gap-3 sm:grid-cols-[repeat(var(--cards),minmax(0,1fr))] sm:gap-4",
    l: "grid-cols-1 gap-3 sm:grid-cols-[repeat(var(--cards),minmax(0,1fr))] sm:gap-4",
    xl: "grid-cols-1 gap-4 sm:grid-cols-[repeat(var(--cards),minmax(0,1fr))]",
};

/**
 * The properties for {@link DeckCardGrid}
 */
export type DeckCardGridProps = {
    /** The groups, already broken up and ordered */
    groups: Array<DeckGroup>;
    /** What the list is broken up by, which decides how a heading is named */
    grouping: DeckGrouping;
    /** What the format has to say, keyed by slot */
    violations: Map<string, Array<SlotViolation>>;
    /** The tags that exist */
    tags: Array<DeckTagResponse>;
    /** How big the cards are drawn */
    size?: DeckTileSize;
    /** Opens a card's dialog */
    onInspect: (card: DeckCardResponse) => void;
    /** Records a new count, left out where the deck is only being looked at */
    onChangeQuantity?: (card: DeckCardResponse, quantity: number) => void;
    /** Takes a card out, left out where the deck is only being looked at */
    onDelete?: (card: DeckCardResponse) => void;
    /** Puts a tag on a card or takes it off, left out where it is only looked at */
    onToggleTag?: (card: DeckCardResponse, tag: DeckTagResponse, on: boolean) => void;
    /** Opens the tag manager */
    onManageTags?: () => void;
    /** Reports which card the pointer or the focus is on, for the number keys */
    onActivate?: (card: DeckCardResponse | null) => void;
    /** Whether a card is showing its back */
    isFlipped: (card: DeckCardResponse) => boolean;
    /** Turns a card over */
    onFlip: (card: DeckCardResponse) => void;
    /** Opens the card's menu where it was asked for */
    onMenu?: (card: DeckCardResponse, at: { x: number; y: number }) => void;
    /** Whether a group is folded away, left out where nothing can be folded */
    isCollapsed?: (key: string) => boolean;
    /** Folds a group away, or opens it again */
    onToggleGroup?: (key: string) => void;
};

/**
 * The deck as cards, which is how a deck is actually looked at.
 *
 * Counts change on the tile itself: hovering one raises a row of controls over
 * the artwork, so a second copy or a cut costs one click and no dialog. Touch
 * has no hover, so the tile still opens the card in full.
 *
 * @returns the grid
 */
export function DeckCardGrid({
    groups,
    grouping,
    violations,
    tags,
    size = "m",
    onInspect,
    onChangeQuantity,
    onDelete,
    onToggleTag,
    onManageTags,
    onActivate,
    isFlipped,
    onFlip,
    onMenu,
    isCollapsed,
    onToggleGroup,
}: DeckCardGridProps) {
    const [t] = useTranslation("deck");
    const labels = useDeckLabels();

    /**
     * What a heading shows
     *
     * A colour is drawn as its mana symbol rather than spelled out: that is how
     * a decklist is read everywhere else, and five words of colour names in a
     * column of headings is noise.
     *
     * @param key the group's slug
     *
     * @returns the heading
     */
    function heading(key: string): ReactNode {
        switch (grouping) {
            case "zone":
                return labels.zone(key as DeckZone);
            case "mana":
                return key === "7" ? t("label.mana-value-cap", { value: key }) : t("label.mana-value", { value: key });
            case "color":
                if (key === "multicolor") return t("label.color-multicolor");
                if (key === "colorless") return <ManaCost value={"{C}"} />;
                return <ManaCost value={`{${key}}`} />;
            case "tag":
                if (key.startsWith("zone:")) return labels.zone(key.slice("zone:".length) as DeckZone);
                return tags.find((tag) => tag.uuid === key)?.name ?? t("label.untagged");
            case "type":
                return key.startsWith("zone:") ? labels.zone(key.slice("zone:".length) as DeckZone) : labels.type(key);
        }
    }

    return (
        <div className={"flex flex-col gap-8"}>
            {groups.map((group) => {
                const maybe = isMaybeGroup(group.key);
                const collapsed = isCollapsed?.(group.key) === true;
                return (
                    <div key={group.key} className={clsx("flex flex-col gap-3", maybe && MAYBE_SECTION)}>
                        <GroupHeading
                            commander={group.key === "zone:Commander"}
                            maybe={maybe}
                            copies={group.copies}
                            withMdfcs={group.withMdfcs}
                            collapsed={collapsed}
                            onToggle={onToggleGroup === undefined ? undefined : () => onToggleGroup(group.key)}
                        >
                            {heading(group.key)}
                        </GroupHeading>
                        {!collapsed && (
                            <ul
                                className={clsx(
                                    "grid",
                                    group.key === "zone:Commander" ? COLUMNS[bigger(size)] : COLUMNS[size],
                                )}
                                style={
                                    {
                                        "--cards": ACROSS[group.key === "zone:Commander" ? bigger(size) : size],
                                    } as CSSProperties
                                }
                            >
                                {group.cards.map((card) => (
                                    <Tile
                                        key={card.uuid}
                                        card={card}
                                        remarks={violations.get(card.uuid) ?? []}
                                        tags={tags}
                                        strip={onToggleTag !== undefined || tags.length > 0}
                                        width={`${Math.round(100 / ACROSS[group.key === "zone:Commander" ? bigger(size) : size])}vw`}
                                        onInspect={onInspect}
                                        onChangeQuantity={onChangeQuantity}
                                        onDelete={onDelete}
                                        onToggleTag={onToggleTag}
                                        onManageTags={onManageTags}
                                        onActivate={onActivate}
                                        flipped={isFlipped(card)}
                                        onFlip={() => onFlip(card)}
                                        onMenu={onMenu}
                                    />
                                ))}
                            </ul>
                        )}
                    </div>
                );
            })}
        </div>
    );
}

/**
 * The size a step up from this one, for the command zone
 *
 * @param size how big the deck's cards are drawn
 *
 * @returns the next size up, the largest staying where it is
 */
export function bigger(size: DeckTileSize): DeckTileSize {
    switch (size) {
        case "3xs":
            return "xxs";
        case "xxs":
            return "xs";
        case "xs":
            return "s";
        case "s":
            return "m";
        case "m":
            return "l";
        case "l":
            return "xl";
        case "xl":
            return "xl";
    }
}

/**
 * The frame the maybe board is drawn in.
 *
 * The maybe board is not part of the deck, and reading it as another section of
 * types would be reading a deck that is not there. The dashed frame says the
 * same thing the heading does, a screen further away.
 */
export const MAYBE_SECTION =
    "rounded-xl border border-dashed border-zinc-950/15 bg-zinc-950/[0.02] p-3 sm:p-4 dark:border-white/20 dark:bg-white/[0.03]";

/** The count pill a group heading wears, worn twice when the MDFCs stretch it */
const COUNT_PILL =
    "rounded-(--radius-pill) bg-zinc-950/5 px-2 py-0.5 text-xs font-medium text-zinc-600 tabular-nums dark:bg-white/10 dark:text-zinc-300";

/**
 * The properties for {@link GroupHeading}
 */
type GroupHeadingProps = {
    /** Whether this is the command zone, which is set apart */
    commander: boolean;
    /** Whether this is the maybe board, which is set apart the other way */
    maybe?: boolean;
    /** How many copies sit under it */
    copies: number;
    /** What the count grows to with the deck's MDFC lands, when it has any */
    withMdfcs?: number;
    /** Whether the group below is folded away */
    collapsed?: boolean;
    /** Folds the group away, or opens it again — left out where nothing folds */
    onToggle?: () => void;
    /** What the group is called */
    children: ReactNode;
};

/**
 * The line above a group: what it is, how much of the deck it is, and the fold.
 *
 * The heading itself is the fold's handle where one is offered: it is the one
 * thing on the line that names the group, so it is what a reader aims at, and
 * it needs no button of its own beside the count.
 *
 * @returns the heading
 */
export function GroupHeading({
    commander,
    maybe = false,
    copies,
    withMdfcs,
    collapsed = false,
    onToggle,
    children,
}: GroupHeadingProps) {
    const [t] = useTranslation("deck");
    const tone = clsx(
        "flex items-center gap-2",
        commander && "text-(--color-brand-700) dark:text-(--color-brand-300)",
        maybe && "text-zinc-500 dark:text-zinc-400",
    );
    const name = (
        <Strong className={tone}>
            {commander && <StarIcon className={"size-4"} />}
            {maybe && <InboxStackIcon className={"size-4"} />}
            {children}
        </Strong>
    );

    return (
        <div className={"flex items-center gap-3"}>
            {onToggle === undefined ? (
                name
            ) : (
                <button
                    type={"button"}
                    onClick={onToggle}
                    aria-expanded={!collapsed}
                    className={
                        "-ml-1 flex items-center gap-1.5 rounded px-1 py-0.5 transition hover:bg-lime-400/15 dark:hover:bg-lime-400/15"
                    }
                >
                    <ChevronDownIcon
                        className={clsx(
                            "size-4 text-zinc-500 transition-transform dark:text-zinc-400",
                            collapsed && "-rotate-90",
                        )}
                    />
                    {name}
                </button>
            )}
            <span className={COUNT_PILL}>{copies}</span>
            {/* A second pill, not one: the first is what the deck holds, this
                is what its optional faces could stretch that to. */}
            {withMdfcs !== undefined && (
                <span className={"flex items-center gap-1.5"}>
                    <span className={"text-xs text-zinc-400 dark:text-zinc-500"}>{t("label.with-mdfcs")}</span>
                    <span className={COUNT_PILL}>{withMdfcs}</span>
                </span>
            )}
            <span className={"h-px flex-1 bg-zinc-950/5 dark:bg-white/10"} />
        </div>
    );
}

/**
 * Whether a tile shows the row under its artwork: finish, Deviation and tags
 *
 * @param card the slot
 * @param strip whether the tile offers its tags
 * @param deviates whether the Physical deck deviates from the slot
 *
 * @returns whether the row is shown
 */
export function showsTileRow(card: DeckCardResponse, strip: boolean, deviates: boolean): boolean {
    return strip || finishOf(card) !== "Nonfoil" || deviates;
}

/**
 * How much a tile adds under its artwork, as a CSS length
 *
 * The row is `h-6` and the remark line one `text-xs` line, each after the tile's `gap-1`.
 *
 * @param row whether the tile shows its row, see {@link showsTileRow}
 * @param remark whether the tile shows a remark line
 *
 * @returns the length
 */
export function tileUnder(row: boolean, remark: boolean): string {
    return `${(row ? 1.75 : 0) + (remark ? 1.25 : 0)}rem`;
}

/**
 * The properties for {@link Tile}
 */
export type TileProps = {
    /** The slot to draw */
    card: DeckCardResponse;
    /** What the format has to say about it */
    remarks: Array<SlotViolation>;
    /** The tags that exist */
    tags: Array<DeckTagResponse>;
    /** Whether the line under the tile is drawn, which keeps a row even */
    strip: boolean;
    /** How wide the card ends up, so the sharper scan is only fetched where it shows */
    width: string;
    /** Opens the card's dialog */
    onInspect: (card: DeckCardResponse) => void;
    /** Records a new count */
    onChangeQuantity?: (card: DeckCardResponse, quantity: number) => void;
    /** Takes the card out */
    onDelete?: (card: DeckCardResponse) => void;
    /** Puts a tag on the card or takes it off */
    onToggleTag?: (card: DeckCardResponse, tag: DeckTagResponse, on: boolean) => void;
    /** Opens the tag manager */
    onManageTags?: () => void;
    /** Reports that the pointer or the focus is on this card */
    onActivate?: (card: DeckCardResponse | null) => void;
    /** Whether this card is showing its back */
    flipped: boolean;
    /** Turns this card over */
    onFlip: () => void;
    /** Opens the card's menu where it was asked for */
    onMenu?: (card: DeckCardResponse, at: { x: number; y: number }) => void;
    /** Classes for the tile itself, for a view that places tiles by hand */
    className?: string;
    /** Inline placement, for the same */
    style?: CSSProperties;
};

/**
 * One card of the deck, with its controls a hover away
 *
 * @returns the tile
 */
export function Tile({
    card,
    remarks,
    tags,
    strip,
    width,
    onInspect,
    onChangeQuantity,
    onDelete,
    onToggleTag,
    onManageTags,
    onActivate,
    flipped,
    onFlip,
    onMenu,
    className,
    style,
}: TileProps) {
    const [t] = useTranslation("deck");
    const labels = useDeckLabels();
    const onSlot = tagsOn(card, tags);

    const zoneName = labels.zone(card.zone);
    // Only the first: the tile has room for one line, and a slot with two
    // things wrong with it is a slot the reader opens anyway.
    const remark = remarks.length === 0 ? null : violationLabel(t, remarks[0], card.zone);
    const printing = card.card;
    const finish = finishOf(card);
    const gameChanger = printing?.game_changer === true;
    const line = useLineDeviation(card.uuid);
    const deviates = lineMarks(line).length > 0;
    const back = artworkOf(printing, "back");
    // The flip is a single tap, so the other side is fetched while this one
    // is being looked at rather than after the tap.
    usePreloadImage(back.image);
    const showBack = back.image !== null && flipped;
    const artwork = showBack ? back : artworkOf(printing, "front");

    return (
        <li
            className={clsx("group/tile flex flex-col gap-1", CONTEXT_MENU_TARGET, className)}
            style={style}
            {...pointerCard(card.uuid)}
            onMouseEnter={() => onActivate?.(card)}
            onMouseLeave={() => onActivate?.(null)}
            onFocus={() => onActivate?.(card)}
            onBlur={() => onActivate?.(null)}
            {...(onMenu === undefined ? {} : contextMenuTrigger((at) => onMenu(card, at)))}
        >
            <div className={"relative"}>
                <button
                    type={"button"}
                    onClick={() => onInspect(card)}
                    aria-label={t("accessibility.inspect-card", {
                        name: printing?.name ?? t("label.unknown-printing"),
                    })}
                    className={clsx(
                        "block w-full rounded-xl transition",
                        // A card the format objects to is framed, not just
                        // marked: the frame is what carries across a deck being
                        // scanned, and it outranks the Game Changer ring — a
                        // card that may not be played is the louder fact.
                        remark !== null
                            ? "ring-2 ring-red-500/80 group-hover/tile:ring-red-500 dark:ring-red-400/70"
                            : gameChanger
                              ? "ring-2 ring-amber-400/70 group-hover/tile:ring-amber-400 dark:ring-amber-300/60"
                              : "ring-1 ring-transparent group-focus-within/tile:ring-2 group-focus-within/tile:ring-(--color-brand-500) group-hover/tile:ring-2 group-hover/tile:ring-(--color-brand-500)",
                    )}
                >
                    <CardThumbnail
                        name={printing?.name ?? ""}
                        image={artwork.image}
                        thumbnail={artwork.thumbnail}
                        sizes={width}
                        finish={finish}
                        className={"w-full rounded-xl"}
                        muted={isAllProxies(line)}
                    />
                </button>

                {/* Every overlay owns a fixed slot. Keeping the flip action in
                    the second slot even without a count stops it jumping when
                    quantities change. */}
                {back.image !== null && (
                    <CardFlipButton flipped={showBack} onFlip={onFlip} position={"top-right"} slot={1} />
                )}

                {card.zone !== "Main" && card.zone !== "Commander" && (
                    <span
                        className={
                            "pointer-events-none absolute bottom-2 left-2 rounded-(--radius-pill) bg-zinc-950/85 px-2.5 py-1 text-[0.6875rem] font-semibold text-white shadow-lg ring-1 ring-white/60 backdrop-blur-sm"
                        }
                    >
                        {zoneName}
                    </span>
                )}

                {card.quantity > 1 && (
                    <span
                        className={
                            "pointer-events-none absolute top-2 right-2 rounded-full bg-zinc-950/85 px-2.5 py-1 text-xs font-bold text-white tabular-nums shadow-lg ring-2 ring-white/75 backdrop-blur-sm"
                        }
                    >
                        ×{card.quantity}
                    </span>
                )}

                {gameChanger && <GameChangerMarker variant={"overlay"} />}

                {/* Hoverable, unlike every other overlay: the mark alone says
                    that something is wrong and never what, and a `title` on a
                    `pointer-events-none` element is a tooltip that never
                    opens. The reason is under the tile as well, for the reader
                    who never hovers. */}
                {remark !== null && (
                    <span
                        className={
                            "absolute top-12 left-2 rounded-full bg-amber-500 p-1.5 text-white shadow-lg ring-2 ring-white/75"
                        }
                        title={remark}
                    >
                        <ExclamationTriangleIcon className={"size-4"} />
                    </span>
                )}

                {onChangeQuantity !== undefined && (
                    <span
                        className={
                            "invisible absolute inset-x-1 bottom-1 flex items-center justify-between gap-1 rounded-lg bg-zinc-950/85 px-1.5 py-1 opacity-0 backdrop-blur-sm transition group-focus-within/tile:visible group-focus-within/tile:opacity-100 group-hover/tile:visible group-hover/tile:opacity-100"
                        }
                    >
                        <button
                            type={"button"}
                            aria-label={t("accessibility.decrease-quantity")}
                            onClick={() => onChangeQuantity(card, card.quantity - 1)}
                            className={"rounded p-1 text-white hover:bg-lime-400/15"}
                        >
                            <MinusIcon className={"size-4"} />
                        </button>
                        <span className={"text-xs font-semibold text-white tabular-nums"}>{card.quantity}</span>
                        <button
                            type={"button"}
                            aria-label={t("accessibility.increase-quantity")}
                            onClick={() => onChangeQuantity(card, card.quantity + 1)}
                            className={"rounded p-1 text-white hover:bg-lime-400/15"}
                        >
                            <PlusIcon className={"size-4"} />
                        </button>
                        {onDelete !== undefined && (
                            <button
                                type={"button"}
                                aria-label={t("accessibility.remove-card")}
                                onClick={() => onDelete(card)}
                                className={"rounded p-1 text-white hover:bg-red-500/80"}
                            >
                                <TrashIcon className={"size-4"} />
                            </button>
                        )}
                    </span>
                )}
            </div>

            {/* Said out loud rather than left to a tooltip: the mark on the
                artwork is what catches the eye, and this is the answer to the
                question it raises. */}
            {remark !== null && (
                <span
                    className={"truncate px-1.5 text-xs font-medium text-amber-700 dark:text-amber-300"}
                    title={remark}
                >
                    {remark}
                </span>
            )}

            {showsTileRow(card, strip, deviates) && (
                <div className={"flex h-6 min-w-0 items-center gap-1.5"}>
                    {/* Under the tile with the tags rather than over the
                        artwork: the picture is the card, and every mark laid on
                        top of it hides a piece of the thing it describes. */}
                    <FoilMark finish={finish} className={"ml-1.5"} />
                    {deviates && (
                        <span className={"flex min-w-0 items-center gap-1 overflow-hidden"}>
                            <DeckLineDeviation entry={card.uuid} />
                        </span>
                    )}
                    {onToggleTag === undefined ? (
                        onSlot.length > 0 && (
                            <span className={"px-1.5"}>
                                <DeckTagDots tags={onSlot} />
                            </span>
                        )
                    ) : (
                        <DeckTagPicker
                            tags={tags}
                            assigned={card.tags}
                            onToggle={(tag, on) => onToggleTag(card, tag, on)}
                            onManage={onManageTags}
                            className={
                                onSlot.length > 0
                                    ? undefined
                                    : "opacity-0 group-focus-within/tile:opacity-100 group-hover/tile:opacity-100"
                            }
                        >
                            {onSlot.length > 0 ? <DeckTagDots tags={onSlot} /> : <TagIcon className={"size-5"} />}
                        </DeckTagPicker>
                    )}
                </div>
            )}
        </li>
    );
}
