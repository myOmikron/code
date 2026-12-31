import { Label, Strong, Switch, SwitchField, Text } from "components";
import { useTranslation } from "react-i18next";
import type { DeckTagResponse } from "src/api/generated";
import { SplitToggle } from "src/components/charts/split-toggle";
import { DeckHandComposition } from "src/components/deck-hand-composition";
import { handViewName } from "src/components/deck-odds";
import type { HandView } from "src/components/deck-odds";
import { ManaCost } from "src/components/mana-cost";
import { StatColumns } from "src/components/workspace/statistics/stat-bars";
import { StatPanel } from "src/components/workspace/statistics/stat-panel";
import { useTabView } from "src/context/workspace-context";
import { useDeckFreeMulligan } from "src/utils/deck-mulligan-settings";
import { HAND_SPLITS, verdictFor } from "src/utils/deck-odds";
import type { DeckOdds, HandVerdict } from "src/utils/deck-odds";
import { formatChance } from "src/utils/format";

/** The colour of each verdict */
const VERDICT_COLORS: Record<HandVerdict, string> = {
    screwed: "var(--color-red-500)",
    half: "var(--color-amber-500)",
    good: "var(--color-success)",
    flooded: "var(--color-red-500)",
};

/** The properties for {@link OpeningHandPanel} */
export type OpeningHandPanelProps = {
    /** The deck, as its house rule about mulligans is remembered */
    mulliganKey: string;
    /** What the deck is likely to do */
    odds: DeckOdds;
    /** The tags that exist */
    tags: Array<DeckTagResponse>;
};

/**
 * What the opening hand tends to hold: how many lands, or which mana values or tags
 *
 * @returns the panel
 */
export function OpeningHandPanel({ mulliganKey, odds, tags }: OpeningHandPanelProps) {
    const [t] = useTranslation("deck");
    const [freeMulligan, setFreeMulligan] = useDeckFreeMulligan(mulliganKey);
    const [view, setView] = useTabView<HandView>("split:hand", "lands");
    const { opening } = odds;
    const hand = freeMulligan ? opening.mulliganed : opening.first;
    const composition = freeMulligan ? opening.composition.mulliganed : opening.composition.first;
    const offered = (["lands", ...HAND_SPLITS] as const).filter(
        (option) => option === "lands" || composition[option].length > 0,
    );
    const chosen = offered.includes(view) ? view : "lands";
    const verdicts: Record<HandVerdict, string> = {
        screwed: t("label.hand-screwed"),
        half: t("label.hand-half"),
        good: t("label.hand-good"),
        flooded: t("label.hand-flooded"),
    };
    const reading =
        chosen !== "lands"
            ? t("description.hand-composition")
            : freeMulligan
              ? t("description.hand-mulliganed")
              : t("description.hand-distribution");

    return (
        <StatPanel
            title={t("heading.opening-hand")}
            hint={`${t("description.opening-hand", { lands: opening.lands, cards: opening.deckSize })} ${reading}`}
            action={
                offered.length > 1 && (
                    <SplitToggle
                        options={offered}
                        value={chosen}
                        onChange={setView}
                        nameOf={(option) => handViewName(t, option)}
                    />
                )
            }
        >
            {chosen === "lands" ? (
                <>
                    <StatColumns
                        label={t("heading.opening-hand")}
                        bars={hand.distribution.map(({ lands, chance }) => ({
                            key: String(lands),
                            label: lands,
                            description: `${t("label.lands")}: ${lands}, ${formatChance(chance)}`,
                            value: chance,
                            text: formatChance(chance),
                            color: VERDICT_COLORS[verdictFor(lands)],
                        }))}
                    />
                    <dl className={"grid grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-x-4 gap-y-0.5 text-xs/5"}>
                        {hand.summary.map(({ verdict, chance }) => (
                            <div key={verdict} className={"flex items-center gap-1.5"}>
                                <span
                                    aria-hidden={true}
                                    className={"size-2 shrink-0 rounded-full"}
                                    style={{ backgroundColor: VERDICT_COLORS[verdict] }}
                                />
                                <dt className={"min-w-0 flex-1 truncate text-zinc-600 dark:text-zinc-300"}>
                                    {verdicts[verdict]}
                                </dt>
                                <dd className={"font-medium text-zinc-950 tabular-nums dark:text-white"}>
                                    {formatChance(chance)}
                                </dd>
                            </div>
                        ))}
                    </dl>
                </>
            ) : (
                <div className={"flex flex-col gap-1.5"}>
                    <DeckHandComposition groups={composition[chosen]} split={chosen} tags={tags} t={t} />
                </div>
            )}
            {opening.colors.length > 0 && (
                <div className={"flex flex-wrap items-center gap-x-3 gap-y-1"} title={t("description.opening-colors")}>
                    <span className={"sr-only"}>{t("description.opening-colors")}</span>
                    {opening.colors.map((color) => (
                        <span key={color.key} className={"flex items-center gap-1"}>
                            <ManaCost value={`{${color.key}}`} />
                            <Strong className={"text-xs tabular-nums"}>{formatChance(color.chance)}</Strong>
                        </span>
                    ))}
                </div>
            )}
            <SwitchField>
                <Label className={"text-xs!"}>{t("label.free-mulligan")}</Label>
                <Switch name={"free-mulligan"} color={"lime"} checked={freeMulligan} onChange={setFreeMulligan} />
            </SwitchField>
        </StatPanel>
    );
}

/** The properties for {@link ThinSupportPanel} */
export type ThinSupportPanelProps = {
    /** What the deck is likely to do */
    odds: DeckOdds;
};

/**
 * The cards whose colours are the least likely to be there in time
 *
 * @returns the panel
 */
export function ThinSupportPanel({ odds }: ThinSupportPanelProps) {
    const [t] = useTranslation("deck");
    return (
        <StatPanel title={t("heading.thin-support")} hint={t("description.thin-support")}>
            {odds.thin.length === 0 ? (
                <Text className={"text-xs"}>{t("label.support-fine", { count: odds.checked })}</Text>
            ) : (
                <ul className={"flex flex-col gap-1.5"}>
                    {odds.thin.map((card) => (
                        <li key={`${card.uuid}-${card.color}`} className={"flex items-center gap-2"}>
                            <ManaCost value={`{${card.color}}`.repeat(card.wanted)} className={"shrink-0"} />
                            <span className={"flex min-w-0 flex-1 flex-col"}>
                                <Strong className={"truncate text-xs"} title={card.name}>
                                    {card.name}
                                </Strong>
                                <Text className={"text-[11px]/4"}>
                                    {t("label.support-detail", { turn: card.turn, sources: card.sources })}
                                </Text>
                            </span>
                            <Strong className={"shrink-0 text-xs text-amber-700 tabular-nums dark:text-amber-300"}>
                                {formatChance(card.chance)}
                            </Strong>
                        </li>
                    ))}
                </ul>
            )}
        </StatPanel>
    );
}
