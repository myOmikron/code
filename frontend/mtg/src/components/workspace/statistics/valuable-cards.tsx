import { Strong } from "components";
import { StatList } from "src/components/workspace/statistics/stat-list";
import { formatCurrency } from "src/utils/format";

/** A card with what its copies are worth */
export type ValuableCard = {
    /** Tells it apart */
    uuid: string;
    /** The card's name */
    name: string;
    /** The name of its set, where the printing matters */
    setName?: string;
    /** Its image, `null` when there is none */
    imageUrl: string | null;
    /** How many copies there are */
    copies: number;
    /** What they are worth together, in euros */
    value: number;
};

/** The properties for {@link ValuableCards} */
export type ValuableCardsProps = {
    /** The cards, the most valuable one first */
    cards: Array<ValuableCard>;
};

/**
 * The most valuable cards, below each other
 *
 * @returns the list
 */
export function ValuableCards({ cards }: ValuableCardsProps) {
    return (
        <StatList rowHeight={32} columnWidth={240} count={cards.length}>
            {cards.map((card) => (
                <li key={card.uuid} className={"flex items-center gap-2 text-xs"}>
                    {card.imageUrl !== null && (
                        <img
                            src={card.imageUrl}
                            crossOrigin={"anonymous"}
                            alt={""}
                            loading={"lazy"}
                            className={
                                "aspect-5/7 h-8 w-auto shrink-0 rounded-sm bg-zinc-200 object-cover dark:bg-zinc-700"
                            }
                        />
                    )}
                    <div className={"flex min-w-0 flex-1 flex-col"}>
                        <Strong className={"truncate"} title={card.name}>
                            {card.name}
                        </Strong>
                        {card.setName !== undefined && (
                            <span className={"truncate text-[11px]/4 text-zinc-500 dark:text-zinc-400"}>
                                {card.setName}
                            </span>
                        )}
                    </div>
                    <span className={"shrink-0 text-zinc-500 dark:text-zinc-400"}>{`×${card.copies}`}</span>
                    <Strong className={"shrink-0 tabular-nums"}>{formatCurrency(card.value)}</Strong>
                </li>
            ))}
        </StatList>
    );
}
