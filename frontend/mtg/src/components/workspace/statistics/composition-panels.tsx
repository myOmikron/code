import { Strong } from "components";
import { useTranslation } from "react-i18next";
import type { DeckTagResponse } from "src/api/generated";
import { TAG_CHART_COLORS } from "src/components/charts/colors";
import { DeckTagMarker } from "src/components/deck-tag-marker";
import { ManaCost } from "src/components/mana-cost";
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
    const figures = [
        [t("label.total-cards"), stats.totalCards],
        [t("label.lands"), stats.lands],
        [t("label.average-mana-value"), stats.averageManaValue.toFixed(2)],
        [t("label.deck-value"), formatCurrency(stats.marketValue)],
    ];
    return (
        <dl
            className={
                "grid grid-cols-2 content-start gap-3 rounded-lg p-3 ring-1 ring-zinc-950/10 dark:bg-white/3 dark:ring-white/10"
            }
        >
            {figures.map(([label, value]) => (
                <div key={label} className={"min-w-0"}>
                    <dt className={"truncate text-xs text-zinc-500 dark:text-zinc-400"}>{label}</dt>
                    <dd className={"text-lg/7 font-semibold text-zinc-950 tabular-nums dark:text-white"}>{value}</dd>
                </div>
            ))}
            {stats.pricedCards < stats.valuedCards && (
                <p className={"col-span-2 text-xs text-zinc-500 dark:text-zinc-400"}>
                    {t("label.priced-cards", { amount: stats.pricedCards })}
                </p>
            )}
        </dl>
    );
}

/**
 * What the spells ask for, against what the deck can make, colour by colour
 *
 * @returns the panel, nothing for a deck without colours
 */
export function ManaSourcesPanel({ stats }: CompositionPanelProps) {
    const [t] = useTranslation("deck");
    const rows = stats.pips
        .map(({ key, cards }) => ({
            key,
            pips: cards,
            sources: stats.manaSources.find((source) => source.key === key)?.cards ?? 0,
        }))
        .filter((row) => row.pips > 0 || row.sources > 0);
    const most = Math.max(1, ...rows.flatMap((row) => [row.pips, row.sources]));
    if (rows.length === 0) return null;

    return (
        <StatPanel title={t("heading.mana-sources")} hint={t("description.mana-sources")}>
            <ul className={"flex flex-col gap-2"}>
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
            </ul>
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
 * @returns the panel, nothing while no card is tagged
 */
export function TagsPanel({ stats, tags }: TagsPanelProps) {
    const [t] = useTranslation("deck");
    const rows = stats.tagStats.filter((row) => row.cards > 0);
    const most = Math.max(1, ...rows.map((row) => row.cards));
    if (!rows.some((row) => tags.some((tag) => tag.uuid === row.key))) return null;

    return (
        <StatPanel title={t("heading.tag-statistics")} hint={t("description.tag-statistics")}>
            <ul className={"flex flex-col gap-2.5"}>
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
                                    "flex flex-wrap gap-x-2.5 text-[11px]/4 text-zinc-500 tabular-nums dark:text-zinc-400"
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
            </ul>
        </StatPanel>
    );
}

/**
 * The most expensive cards
 *
 * @returns the panel, nothing while no card has a price
 */
export function ValuablePanel({ stats }: CompositionPanelProps) {
    const [t] = useTranslation("deck");
    if (stats.topCards.length === 0) return null;

    return (
        <StatPanel title={t("heading.most-valuable")}>
            <ul className={"flex flex-col gap-1.5"}>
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
            </ul>
        </StatPanel>
    );
}
