import { MagnifyingGlassIcon } from "@heroicons/react/20/solid";
import clsx from "clsx";
import { Badge, Strong, Text } from "components";
import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import type { CardFinish } from "src/api/generated";
import { CardFlipButton } from "src/components/card-flip-button";
import { CardmarketLink } from "src/components/cardmarket-link";
import { ExternalLinkRow } from "src/components/external-link-row";
import { FoilFrame } from "src/components/foil-frame";
import { ManaCost } from "src/components/mana-cost";
import { MarketPrice } from "src/components/market-price";
import { PriceHistoryPanel } from "src/components/price-history-panel";
import { SimilarCards } from "src/components/similar-cards";
import type { CardmarketCard } from "src/utils/cardmarket";
import type { Printing } from "src/utils/scryfall";
import { usePreloadImage } from "src/utils/use-preload-image";

/**
 * The catalog's own row for a printing, as this dialog reads it
 *
 * The shop link needs the product id, and the price needs the rest: Scryfall
 * quotes a euro price for the English printing alone, so a German card comes
 * out of the card object unpriced and out of the catalog priced (see
 * `Printing::inherit_from_english`).
 */
export type MarketPrinting = CardmarketCard & {
    /** Market price in euro cents, absent when the catalog has none */
    price_eur_cents?: number | null;
};

/** The properties for {@link CardDetail} */
export type CardDetailProps = {
    /** The printing to show */
    printing: Printing;
    /** The same printing as the catalog holds it, for the Cardmarket link and the price of a card that is not English */
    market?: MarketPrinting | null;
    /** The finish to render the artwork in and to read the price history for */
    finish?: CardFinish;
    /** Rows shown below the card, e.g. how many copies are filed and in what shape */
    details?: Array<{ label: string; value: ReactNode }>;
    /** Whether what the card is worth is shown, `true` unless said otherwise */
    prices?: boolean;
    /** Sizes itself by the Workspace Tab around it instead of the window */
    inTab?: boolean;
    /** Runs a search for similar cards elsewhere, e.g. in a Tab; a dialog opens where it is left out */
    onSearch?: (query: string) => void;
    /** What follows the rows, e.g. the card's tags */
    children?: ReactNode;
};

/**
 * One printing in full: artwork, rules text, print run, prices and where to buy it. The thumbnail a
 * list already loaded shows until the large scan is there.
 *
 * @returns the card, without its name
 */
export function CardDetail({
    printing,
    market = null,
    finish = "Nonfoil",
    details = [],
    prices = true,
    inTab = false,
    onSearch,
    children,
}: CardDetailProps) {
    const [t] = useTranslation("collection");
    const [flipped, setFlipped] = useState(false);

    useEffect(() => setFlipped(false), [printing.id]);

    const back = printing.backLargeImageUrl ?? printing.backImageUrl ?? null;
    usePreloadImage(back);
    const showBack = flipped && back !== null;

    const thumbnail = showBack ? null : (printing.imageUrl ?? null);

    const catalogPrice = market?.price_eur_cents == null ? null : market.price_eur_cents / 100;
    const price = prices ? (printing.priceEur ?? catalogPrice) : null;

    return (
        <div className={clsx("flex flex-col gap-5", inTab ? "@xl:flex-row" : "sm:flex-row")}>
            {printing.largeImageUrl !== null && (
                <FoilFrame
                    finish={finish}
                    image={showBack ? back : printing.largeImageUrl}
                    className={clsx(
                        "aspect-5/7 w-full shrink-0 rounded-xl bg-zinc-200 dark:bg-zinc-700",
                        inTab ? "max-w-72 self-center @xl:w-64 @xl:self-start" : "self-start sm:w-72 lg:w-80",
                    )}
                >
                    {thumbnail !== null && (
                        <img
                            src={thumbnail}
                            crossOrigin={"anonymous"}
                            alt={""}
                            aria-hidden={true}
                            className={"absolute inset-0 block size-full scale-105 object-cover blur-[2px]"}
                        />
                    )}
                    <img
                        src={showBack ? back : printing.largeImageUrl}
                        crossOrigin={"anonymous"}
                        alt={printing.name}
                        decoding={"async"}
                        fetchPriority={"high"}
                        className={"relative block size-full object-cover"}
                    />
                    {back !== null && (
                        <CardFlipButton
                            flipped={showBack}
                            onFlip={() => setFlipped(!flipped)}
                            position={"bottom-right"}
                        />
                    )}
                </FoilFrame>
            )}
            <div className={"flex min-w-0 flex-1 flex-col gap-4"}>
                {printing.faces.length > 1 ? (
                    printing.faces.map((face, index) => (
                        <div
                            key={face.name || index}
                            className={
                                index > 0
                                    ? "flex flex-col gap-2 border-t border-zinc-950/10 pt-4 dark:border-white/10"
                                    : "flex flex-col gap-2"
                            }
                        >
                            <div className={"flex items-center justify-between gap-3"}>
                                <Strong className={"min-w-0 truncate"}>{face.name}</Strong>
                                {face.manaCost !== "" && <ManaCost value={face.manaCost} />}
                            </div>
                            {face.typeLine !== "" && <Text className={"text-xs"}>{face.typeLine}</Text>}
                            {face.oracleText !== "" && <Text className={"whitespace-pre-line"}>{face.oracleText}</Text>}
                        </div>
                    ))
                ) : (
                    <>
                        {printing.typeLine !== "" && <Text>{printing.typeLine}</Text>}

                        {printing.oracleText !== "" && (
                            <Text className={"whitespace-pre-line"}>{printing.oracleText}</Text>
                        )}
                    </>
                )}

                <div className={"flex flex-wrap items-center gap-2"}>
                    <Badge color={"zinc"}>
                        {printing.setCode} #{printing.collectorNumber}
                    </Badge>
                    {printing.rarity !== "" && <Badge color={"zinc"}>{printing.rarity}</Badge>}
                    {price !== null && (
                        <Badge color={"green"}>
                            <MarketPrice value={price} lang={market?.lang} />
                        </Badge>
                    )}
                </div>
                <Text className={"text-xs"}>{printing.setName}</Text>

                {details.length > 0 && (
                    <dl className={"flex flex-col gap-1 border-t border-zinc-950/10 pt-4 dark:border-white/10"}>
                        {details.map((detail) => (
                            <div key={detail.label} className={"flex items-center justify-between gap-4 text-sm"}>
                                <dt className={"text-zinc-500 dark:text-zinc-400"}>{detail.label}</dt>
                                <dd className={"text-right text-zinc-950 dark:text-white"}>{detail.value}</dd>
                            </div>
                        ))}
                    </dl>
                )}

                {children}

                <SimilarCards
                    key={printing.id}
                    printing={printing.id}
                    onSearch={onSearch}
                    className={"border-t border-zinc-950/10 pt-4 dark:border-white/10"}
                />

                {prices && (
                    <PriceHistoryPanel
                        printing={printing.id}
                        finish={finish}
                        inTab={inTab}
                        className={"border-t border-zinc-950/10 pt-4 dark:border-white/10"}
                    />
                )}

                <div className={"flex flex-col gap-2 border-t border-zinc-950/10 pt-4 dark:border-white/10"}>
                    <Text className={"text-xs"}>{t("label.open-on")}</Text>
                    {printing.scryfallUrl !== "" && (
                        <ExternalLinkRow href={printing.scryfallUrl} label={t("button.open-on-scryfall")}>
                            <span
                                className={"flex items-center gap-2 text-sm font-medium text-zinc-950 dark:text-white"}
                            >
                                <MagnifyingGlassIcon className={"size-4 shrink-0"} aria-hidden={true} />
                                {"Scryfall"}
                            </span>
                        </ExternalLinkRow>
                    )}
                    <CardmarketLink card={market} finish={finish} variant={"row"} />
                </div>
            </div>
        </div>
    );
}
