import clsx from "clsx";
import type { CSSProperties } from "react";
import { Badge, Strong, Text } from "components";
import { useTranslation } from "react-i18next";
import type { ListedEntryResponse } from "src/api/generated";
import { CardFlipButton } from "src/components/card-flip-button";
import { CardmarketLink } from "src/components/cardmarket-link";
import { CardTagMarkers } from "src/components/card-tag-markers";
import { CardThumbnail } from "src/components/card-thumbnail";
import { ACROSS, COLUMNS } from "src/components/deck-card-grid";
import type { DeckTileSize } from "src/utils/deck-view-settings";
import { unitPrice } from "src/components/card-view";
import { CONTEXT_MENU_TARGET, contextMenuTrigger } from "src/components/context-menu";
import { MarketPrice } from "src/components/market-price";
import type { CardViewProps } from "src/components/card-view";
import { pointerCard } from "src/utils/use-pointer-card";
import { usePreloadImages } from "src/utils/use-preload-image";
import { artworkOf } from "src/utils/card-artwork";
import { useFlippedCards } from "src/utils/use-flipped-cards";

/**
 * The grid: artwork first, everything else kept to a caption.
 *
 * For finding a card by looking at it — the way one flips through a binder
 * rather than reading an inventory. Counts and prices are still there, but they
 * sit under the picture instead of competing with it, and editing happens in
 * the dialog a card opens into.
 *
 * @returns the grid
 */
export function CardViewGrid({
    entries,
    onInspect,
    prices = true,
    onMenu,
    tags,
    selected,
    onActivate,
    isFlipped,
    onFlip,
    size = "m",
    columns,
}: CardViewProps & {
    /** How big the cards are drawn, a step of the deck's size slider */
    size?: DeckTileSize;
}) {
    const [t] = useTranslation("collection");
    const own = useFlippedCards();
    const flippedOf = isFlipped ?? ((entry: ListedEntryResponse) => own.isFlipped(entry.uuid));
    const flip = onFlip ?? ((entry: ListedEntryResponse) => own.toggle(entry.uuid));
    // Every second side at once: the flip is a tap away on any of these
    // rows, and a hook cannot be called from inside the loop below.
    usePreloadImages(entries.map((entry) => artworkOf(entry.card, "back").image));

    return (
        <ul
            className={columns === undefined ? clsx("grid", COLUMNS[size]) : "grid gap-2 @xl:gap-3"}
            style={
                columns === undefined
                    ? ({ "--cards": ACROSS[size] } as CSSProperties)
                    : { gridTemplateColumns: columns }
            }
        >
            {entries.map((entry) => {
                const card = entry.card;
                const price = unitPrice(entry);
                const back = artworkOf(card, "back");
                const showBack = back.image !== null && flippedOf(entry);
                const artwork = showBack ? back : artworkOf(card, "front");

                return (
                    <li
                        key={entry.uuid}
                        {...pointerCard(entry.uuid)}
                        onMouseEnter={() => onActivate?.(entry)}
                        className={clsx(
                            "relative",
                            selected === entry.uuid && "rounded-(--radius-card) ring-2 ring-(--color-brand-500)",
                            CONTEXT_MENU_TARGET,
                        )}
                        {...(onMenu === undefined ? {} : contextMenuTrigger((at) => onMenu(entry, at)))}
                    >
                        {/* Artwork and caption sit on one surface with one
                            border around both. Floating the text under a bare
                            image left it ambiguous which card it belonged to —
                            in a grid the nearest text is as easily read as
                            belonging to the tile below. */}
                        <button
                            type={"button"}
                            onClick={() => onInspect(entry)}
                            className={
                                "group/tile block w-full rounded-xl bg-(--surface-card) p-1.5 text-left ring-1 ring-zinc-950/5 transition hover:ring-lime-500/60 sm:not-in-data-tab:p-2 dark:ring-white/10 dark:hover:ring-lime-500/60"
                            }
                            aria-label={t("accessibility.inspect-card", {
                                name: card?.name ?? t("label.unknown-printing"),
                            })}
                        >
                            <span className={"relative block"}>
                                <CardThumbnail
                                    name={card?.name ?? ""}
                                    image={artwork.image}
                                    finish={entry.finish}
                                    className={"w-full rounded-lg"}
                                />
                                {/* Over the artwork rather than beside it: the
                                    count is the one number wanted while looking
                                    at pictures, and a caption line for it would
                                    cost a row of height per card. */}
                                {entry.quantity > 1 && (
                                    <span
                                        className={
                                            "absolute top-2 right-2 rounded-full bg-zinc-950/85 px-2.5 py-1 text-xs font-bold text-white tabular-nums shadow-lg ring-2 ring-white/75 backdrop-blur-sm"
                                        }
                                    >
                                        ×{entry.quantity}
                                    </span>
                                )}
                            </span>

                            <span className={"mt-2 block px-0.5 pb-0.5"}>
                                <Strong className={"block truncate text-sm group-hover/tile:underline"}>
                                    {card?.name ?? t("label.unknown-printing")}
                                </Strong>
                                <span className={"mt-1.5 flex items-center justify-between gap-2"}>
                                    <Text className={"truncate text-xs"}>{card?.set_code ?? ""}</Text>
                                    {prices && price !== null && (
                                        <Badge color={"green"}>
                                            <MarketPrice value={price * entry.quantity} lang={card?.lang} />
                                        </Badge>
                                    )}
                                </span>
                                <CardTagMarkers on={entry.tags} tags={tags} />
                            </span>
                        </button>
                        {/* Beside the tile rather than inside it: the whole tile
                            is the button that opens the card, and neither an
                            anchor nor a button nested in one is markup a browser
                            agrees on. Over the artwork, opposite the count. */}
                        <span
                            className={
                                "absolute top-3.5 left-3.5 flex items-center gap-1 sm:not-in-data-tab:top-4 sm:not-in-data-tab:left-4"
                            }
                        >
                            <CardmarketLink card={card} finish={entry.finish} variant={"overlay"} />
                            {back.image !== null && <CardFlipButton flipped={showBack} onFlip={() => flip(entry)} />}
                        </span>
                    </li>
                );
            })}
        </ul>
    );
}
