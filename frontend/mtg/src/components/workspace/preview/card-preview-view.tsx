import { Badge, Strong, Text } from "components";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { CardFinish, DeckTagResponse } from "src/api/generated";
import { CardFlipButton } from "src/components/card-flip-button";
import { CardThumbnail } from "src/components/card-thumbnail";
import { DeckTagBadge } from "src/components/deck-tag-picker";
import { GameChangerMarker } from "src/components/game-changer-marker";
import { ManaCost } from "src/components/mana-cost";
import { MarketPrice } from "src/components/market-price";
import { PreviewOracleTags } from "src/components/workspace/preview/preview-oracle-tags";
import { useTabShown } from "src/context/workspace-context";
import { usePreloadImage } from "src/utils/use-preload-image";
import { useRested } from "src/utils/use-rested";
import type { Printing } from "src/utils/scryfall";

/** How long a card has to show before the server is asked about it, in ms */
export const REST = 250;

/** The properties for {@link CardPreviewView} */
export type CardPreviewViewProps = {
    /** The card */
    printing: Printing;
    /** The finish it is drawn in */
    finish: CardFinish;
    /** What it costs in euro, with all its copies, `null` where that is not known */
    price: number | null;
    /** The language of the printing, left out where it is not known */
    lang?: string;
    /** Whether it is a Game Changer */
    gameChanger: boolean;
    /** What its deck or collection knows about it */
    facts?: Array<string>;
    /** The tags players put on it */
    tags?: Array<DeckTagResponse>;
    /** Whether its list shows its back */
    flipped: boolean;
};

/**
 * One card, big enough to read, with the facts its artwork does not tell. The card can be turned over
 * here without turning it over in its list.
 *
 * @returns the card, beside its facts where the Tab is wide
 */
export function CardPreviewView(props: CardPreviewViewProps) {
    const { printing, finish, price, lang, gameChanger, facts = [], tags = [], flipped } = props;
    const [tg] = useTranslation();
    const [turned, setTurned] = useState({ printing: printing.id, flipped, back: flipped });
    const rested = useRested(printing.id, REST);
    const shown = useTabShown();
    const same = turned.printing === printing.id && turned.flipped === flipped;
    const backImage = printing.backLargeImageUrl ?? printing.backImageUrl;
    const back = backImage !== null && (same ? turned.back : flipped);
    usePreloadImage(shown ? backImage : null);

    return (
        <div data-card-preview={printing.name} className={"flex flex-col gap-3 p-3 @lg:flex-row @lg:gap-5 @lg:p-4"}>
            <div className={"relative mx-auto w-full max-w-sm shrink-0 self-start @lg:mx-0 @lg:w-64"}>
                <CardThumbnail
                    name={printing.name}
                    image={back ? backImage : (printing.largeImageUrl ?? printing.imageUrl)}
                    finish={finish}
                    className={"w-full rounded-xl"}
                />
                {backImage !== null && (
                    <CardFlipButton
                        flipped={back}
                        onFlip={() => setTurned({ printing: printing.id, flipped, back: !back })}
                        position={"top-right"}
                    />
                )}
            </div>
            <div className={"flex min-w-0 flex-1 flex-col gap-2"}>
                <div className={"flex items-start justify-between gap-2"}>
                    <Strong className={"min-w-0"}>{printing.name}</Strong>
                    {printing.manaCost !== "" && <ManaCost value={printing.manaCost} className={"shrink-0"} />}
                </div>
                <Text className={"text-xs"}>{printing.typeLine}</Text>
                <div className={"flex flex-wrap items-center gap-1.5"}>
                    {facts.map((fact) => (
                        <Badge key={fact} color={"zinc"}>
                            {fact}
                        </Badge>
                    ))}
                    <Badge color={"zinc"}>{`${printing.setCode} #${printing.collectorNumber}`}</Badge>
                    {price !== null && (
                        <Badge color={"green"}>
                            <MarketPrice value={price} lang={lang} />
                        </Badge>
                    )}
                    {gameChanger && <GameChangerMarker short={true} />}
                </div>
                {tags.length > 0 && (
                    <div aria-label={tg("label.tab-tags")} className={"flex flex-wrap items-center gap-1.5"}>
                        {tags.map((tag) => (
                            <DeckTagBadge key={tag.uuid} tag={tag} />
                        ))}
                    </div>
                )}
                <PreviewOracleTags key={printing.id} printing={printing.id} wanted={rested && shown} />
            </div>
        </div>
    );
}
