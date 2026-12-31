import { Strong } from "components";
import { useTranslation } from "react-i18next";
import type { DeckTagResponse } from "src/api/generated";
import { TAG_CHART_COLORS } from "src/components/charts/colors";
import { DeckTagMarker } from "src/components/deck-tag-marker";
import { ManaCost } from "src/components/mana-cost";
import { StatFigures } from "src/components/workspace/statistics/stat-figures";
import { StatList } from "src/components/workspace/statistics/stat-list";
import { StatPanel } from "src/components/workspace/statistics/stat-panel";
import type { DeckStats } from "src/utils/deck-stats";
import { TAG_COLOR_FALLBACK, TAG_ICON_FALLBACK, tagColor } from "src/utils/deck-tags";
import { formatCurrency } from "src/utils/format";

/** The properties for the panels about what a deck is made of */
export type CompositionPanelProps = {
    /** Everything already counted */
    stats: DeckStats;
};

/** The properties for {@link Track} */
type TrackProps = {
    /** How much of it is filled, between zero and one */
    share: number;
    /** What it is filled with */
    color: string;
};

/**
 * A thin bar
 *
 * @returns the bar
 */
function Track({ share, color }: TrackProps) {
    return (
        <div className={"h-1.5 w-full rounded-full bg-zinc-950/5 dark:bg-white/10"}>
            <div className={"h-full rounded-full"} style={{ width: `${share * 100}%`, backgroundColor: color }} />
        </div>
    );
}

/**
 * The headline numbers
 *
 * @returns the panel
 */
export function KeyFigures({ stats }: CompositionPanelProps) {
    const [t] = useTranslation("deck");
    return (
        <StatFigures
            figures={[
                { label: t("label.total-cards"), value: stats.totalCards },
                { label: t("label.lands"), value: stats.lands },
                { label: t("label.average-mana-value"), value: stats.averageManaValue.toFixed(2) },
                { label: t("label.deck-value"), value: formatCurrency(stats.marketValue) },
            ]}
            note={
                stats.pricedCards < stats.valuedCards
                    ? t("label.priced-cards", { amount: stats.pricedCards })
                    : undefined
            }
        />
    );
}

/**
 * What the spells ask for of each colour, and how many copies make it
 *
 * @param stats everything already counted
 *
 * @returns the colours with either, none for a deck without colours
 */
export function manaBalanceOf(stats: DeckStats): Array<{ key: string; pips: number; sources: number }> {
    return stats.pips
        .map(({ key, cards }) => ({
            key,
            pips: cards,
            sources: stats.manaSources.find((source) => source.key === key)?.cards ?? 0,
        }))
        .filter((row) => row.pips > 0 || row.sources > 0);
}

/**
 * What the spells ask for, against what the deck can make, colour by colour
 *
 * @returns the panel
 */
export function ManaSourcesPanel({ stats }: CompositionPanelProps) {
    const [t] = useTranslation("deck");
    const rows = manaBalanceOf(stats);
    const most = Math.max(1, ...rows.flatMap((row) => [row.pips, row.sources]));

    return (
        <StatPanel title={t("heading.mana-sources")} hint={t("description.mana-sources")}>
            <StatList rowHeight={32} count={rows.length}>
                {rows.map((row) => (
                    <li key={row.key} className={"flex items-center gap-2"}>
                        <ManaCost value={`{${row.key}}`} className={"shrink-0"} />
                        <div className={"flex min-w-0 flex-1 flex-col gap-0.5"}>
                            <div className={"flex justify-between gap-2 text-[11px]/4 tabular-nums"}>
                                <span className={"text-zinc-500 dark:text-zinc-400"}>
                                    {t("label.pips-count", { count: row.pips })}
                                </span>
                                <span className={"font-medium text-zinc-950 dark:text-white"}>
                                    {t("label.sources-count", { count: row.sources })}
                                </span>
                            </div>
                            <Track share={row.pips / most} color={"var(--color-zinc-400)"} />
                            <Track share={row.sources / most} color={"var(--color-brand-500)"} />
                        </div>
                    </li>
                ))}
            </StatList>
        </StatPanel>
    );
}

/** The properties for {@link TagsPanel} */
export type TagsPanelProps = CompositionPanelProps & {
    /** The tags that exist */
    tags: Array<DeckTagResponse>;
};

/**
 * What each tag holds
 *
 * @returns the panel
 */
export function TagsPanel({ stats, tags }: TagsPanelProps) {
    const [t] = useTranslation("deck");
    const rows = stats.tagStats.filter((row) => row.cards > 0);
    const most = Math.max(1, ...rows.map((row) => row.cards));

    return (
        <StatPanel title={t("heading.tag-statistics")} hint={t("description.tag-statistics")}>
            <StatList rowHeight={50} columnWidth={336} count={rows.length}>
                {rows.map((row) => {
                    const tag = tags.find((candidate) => candidate.uuid === row.key);
                    const color = tag === undefined ? TAG_COLOR_FALLBACK : tagColor(tag.color);
                    return (
                        <li key={row.key} className={"flex flex-col gap-1"}>
                            <div className={"flex items-center gap-1.5"}>
                                <DeckTagMarker
                                    size={"sm"}
                                    color={color}
                                    icon={tag?.icon ?? TAG_ICON_FALLBACK}
                                    className={tag === undefined ? "opacity-60" : undefined}
                                />
                                <Strong className={"min-w-0 flex-1 truncate text-xs"}>
                                    {tag?.name ?? t("label.untagged")}
                                </Strong>
                                <Strong className={"shrink-0 text-xs tabular-nums"}>{formatCurrency(row.value)}</Strong>
                            </div>
                            <Track share={row.cards / most} color={TAG_CHART_COLORS[color]} />
                            <div
                                className={
                                    "flex flex-wrap gap-x-2.5 text-[11px]/4 text-zinc-500 tabular-nums in-data-[shape=flat]:flex-nowrap in-data-[shape=flat]:whitespace-nowrap dark:text-zinc-400"
                                }
                            >
                                <span>{t("label.cards-count", { count: row.cards })}</span>
                                <span>
                                    {t("label.tag-share", {
                                        percent: Math.round((row.cards / Math.max(1, stats.totalCards)) * 100),
                                    })}
                                </span>
                                <span>{t("label.tag-average-mana", { value: row.averageManaValue.toFixed(2) })}</span>
                                {row.lands > 0 && <span>{t("label.tag-lands", { count: row.lands })}</span>}
                            </div>
                        </li>
                    );
                })}
            </StatList>
        </StatPanel>
    );
}

/**
 * The most expensive cards
 *
 * @returns the panel
 */
export function ValuablePanel({ stats }: CompositionPanelProps) {
    const [t] = useTranslation("deck");

    return (
        <StatPanel title={t("heading.most-valuable")}>
            <StatList rowHeight={32} columnWidth={240} count={stats.topCards.length}>
                {stats.topCards.map((card) => (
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
                        <Strong className={"min-w-0 flex-1 truncate"} title={card.name}>
                            {card.name}
                        </Strong>
                        <span className={"shrink-0 text-zinc-500 dark:text-zinc-400"}>{`×${card.copies}`}</span>
                        <Strong className={"shrink-0 tabular-nums"}>{formatCurrency(card.value)}</Strong>
                    </li>
                ))}
            </StatList>
        </StatPanel>
    );
}
