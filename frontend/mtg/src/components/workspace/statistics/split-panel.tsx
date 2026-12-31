import { useTranslation } from "react-i18next";
import type { DeckTagResponse } from "src/api/generated";
import { MAGIC_COLORS, seriesColor } from "src/components/charts/colors";
import { FacetBars } from "src/components/charts/facet-bars";
import { SplitToggle } from "src/components/charts/split-toggle";
import { ColorPip } from "src/components/color-pip";
import { useDeckLabels } from "src/components/deck-labels";
import { facetOf, splitName } from "src/components/deck-split-chart";
import { StatColumns, StatRows } from "src/components/workspace/statistics/stat-bars";
import { StatPanel } from "src/components/workspace/statistics/stat-panel";
import { useStatPlace } from "src/components/workspace/statistics/stat-sections";
import { useTabView } from "src/context/workspace-context";
import { DECK_SPLITS } from "src/utils/deck-stats";
import type { DeckSplit, SplitChart } from "src/utils/deck-stats";

/** How the small charts lie in one row */
const FACETS_FLAT = { columns: "grid-flow-col auto-cols-[11rem]", rows: "grid-flow-col auto-cols-[15rem]" };

/** The properties for {@link SplitPanel} */
export type SplitPanelProps = {
    /** Tells the chart apart from the others of the Tab, which remembers how each is split */
    id: string;
    /** The heading */
    title: string;
    /** What is being counted */
    hint?: string;
    /** The bars, counted for every split */
    chart: SplitChart;
    /** The tags that exist */
    tags: Array<DeckTagResponse>;
    /** What a bar is labelled with */
    labelOf: (key: string) => string;
    /** What a bar is called in words, its label by default */
    nameOf?: (key: string) => string;
    /** How a count is said, e.g. `3 Karten` */
    countLabel: (count: number) => string;
    /** Whether the bars are colours and carry a pip instead of a name */
    pips?: boolean;
    /** Whether the bars lie down, for names too long to stand under one */
    rows?: boolean;
    /** The splits to offer, every one by default */
    splits?: Array<DeckSplit>;
    /** The colour of a bar, given its key and its place */
    colorOf?: (key: string, index: number) => string | undefined;
};

/**
 * A chart of the deck that can be split by colour, card type or tag into small ones on one scale
 *
 * @returns the panel
 */
export function SplitPanel({
    id,
    title,
    hint,
    chart,
    tags,
    labelOf,
    nameOf = labelOf,
    countLabel,
    pips = false,
    rows = false,
    splits = DECK_SPLITS,
    colorOf = pips ? (key) => MAGIC_COLORS[key] : undefined,
}: SplitPanelProps) {
    const [t] = useTranslation("deck");
    const labels = useDeckLabels();
    const [split, setSplit] = useTabView<DeckSplit>(`split:${id}`, "all");
    const offered = splits.filter((option) => option === "all" || chart.segments[option].length > 1);
    const chosen = offered.includes(split) ? split : "all";
    const mark = (key: string) => (pips ? <ColorPip bucket={key} label={labelOf(key)} /> : labelOf(key));
    const Bars = rows ? StatRows : StatColumns;
    const { shape, size } = useStatPlace();

    return (
        <StatPanel
            title={title}
            hint={hint}
            action={
                offered.length > 1 && (
                    <SplitToggle
                        options={offered}
                        value={chosen}
                        onChange={setSplit}
                        nameOf={(option) => splitName(t, option)}
                    />
                )
            }
        >
            {chosen === "all" ? (
                <Bars
                    label={title}
                    bars={chart.bars.all.map((bar, index) => {
                        const value = bar.segments.reduce((sum, segment) => sum + segment.cards, 0);
                        return {
                            key: bar.key,
                            label: mark(bar.key),
                            description: `${nameOf(bar.key)}: ${countLabel(value)}`,
                            value,
                            color: colorOf?.(bar.key, index) ?? seriesColor(0),
                        };
                    })}
                />
            ) : (
                <FacetBars
                    facets={chart.segments[chosen].map((key, index) => ({
                        ...facetOf(chosen, key, index, tags, t, labels.color, labels.type),
                        bars: chart.bars[chosen].map((bar) => ({
                            key: bar.key,
                            cards: bar.segments.find((segment) => segment.key === key)?.cards ?? 0,
                        })),
                    }))}
                    countLabel={countLabel}
                    xName={nameOf}
                    xLabel={mark}
                    layout={rows ? "rows" : "columns"}
                    fill={shape === "flat" || size === "big"}
                    barColor={rows && colorOf === undefined ? undefined : (key) => colorOf?.(key, 0)}
                    columns={
                        shape === "flat"
                            ? FACETS_FLAT[rows ? "rows" : "columns"]
                            : rows
                              ? "grid-cols-1"
                              : shape === "large" && size === "big"
                                ? "grid-cols-2 @4xl:grid-cols-3"
                                : "grid-cols-2"
                    }
                />
            )}
        </StatPanel>
    );
}
