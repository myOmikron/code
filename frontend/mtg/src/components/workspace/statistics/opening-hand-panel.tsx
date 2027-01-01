import clsx from "clsx";
import { Label, Strong, Switch, SwitchField, Text } from "components";
import { useTranslation } from "react-i18next";
import type { DeckTagResponse } from "src/api/generated";
import { SplitToggle } from "src/components/charts/split-toggle";
import { DeckHandComposition } from "src/components/deck-hand-composition";
import { handViewName } from "src/components/deck-odds";
import type { HandView } from "src/components/deck-odds";
import { ManaCost } from "src/components/mana-cost";
import { StatColumns } from "src/components/workspace/statistics/stat-bars";
import { StatList } from "src/components/workspace/statistics/stat-list";
import { StatPanel } from "src/components/workspace/statistics/stat-panel";
import { useStatPlace } from "src/components/workspace/statistics/stat-sections";
import { useTabView } from "src/context/workspace-context";
import { useDeckFreeMulligan } from "src/utils/deck-mulligan-settings";
import { HAND_SPLITS, verdictFor } from "src/utils/deck-odds";
import type { DeckOdds, HandVerdict } from "src/utils/deck-odds";
import { formatChance } from "src/utils/format";
import { useAppLanguage } from "src/utils/use-app-language";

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
    const language = useAppLanguage();
    const [freeMulligan, setFreeMulligan] = useDeckFreeMulligan(mulliganKey);
    const [view, setView] = useTabView<HandView>("split:hand", "lands");
    const flat = useStatPlace().shape === "flat";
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
            <div className={clsx("flex flex-1 gap-2", flat ? "min-h-0 gap-x-6" : "flex-col")}>
                {chosen === "lands" ? (
                    <StatColumns
                        label={t("heading.opening-hand")}
                        bars={hand.distribution.map(({ lands, chance }) => ({
                            key: String(lands),
                            label: lands,
                            description: `${t("label.lands")}: ${lands}, ${formatChance(chance, language)}`,
                            value: chance,
                            text: formatChance(chance, language),
                            color: VERDICT_COLORS[verdictFor(lands)],
                        }))}
                    />
                ) : (
                    <div className={clsx("flex flex-col gap-1.5", flat && "w-80 shrink-0 overflow-y-auto pr-3")}>
                        <DeckHandComposition
                            groups={composition[chosen]}
                            split={chosen}
                            tags={tags}
                            t={t}
                            language={language}
                        />
                    </div>
                )}
                <div className={clsx("flex flex-col gap-2", flat && "w-44 shrink-0")}>
                    {chosen === "lands" && (
                        <dl
                            className={
                                "grid grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-x-4 gap-y-0.5 text-xs/5"
                            }
                        >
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
                                        {formatChance(chance, language)}
                                    </dd>
                                </div>
                            ))}
                        </dl>
                    )}
                    {opening.colors.length > 0 && (
                        <div
                            className={"flex flex-wrap items-center gap-x-3 gap-y-1"}
                            title={t("description.opening-colors")}
                        >
                            <span className={"sr-only"}>{t("description.opening-colors")}</span>
                            {opening.colors.map((color) => (
                                <span key={color.key} className={"flex items-center gap-1"}>
                                    <ManaCost value={`{${color.key}}`} />
                                    <Strong className={"text-xs tabular-nums"}>
                                        {formatChance(color.chance, language)}
                                    </Strong>
                                </span>
                            ))}
                        </div>
                    )}
                    <SwitchField>
                        <Label className={"text-xs!"}>{t("label.free-mulligan")}</Label>
                        <Switch
                            name={"free-mulligan"}
                            color={"lime"}
                            checked={freeMulligan}
                            onChange={setFreeMulligan}
                        />
                    </SwitchField>
                </div>
            </div>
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
    const language = useAppLanguage();
    return (
        <StatPanel title={t("heading.thin-support")} hint={t("description.thin-support")}>
            {odds.thin.length === 0 ? (
                <Text className={"text-xs"}>{t("label.support-fine", { count: odds.checked })}</Text>
            ) : (
                <StatList rowHeight={32} columnWidth={240} count={odds.thin.length}>
                    {odds.thin.map((card) => (
                        <li key={`${card.uuid}-${card.color}`} className={"flex items-center gap-2"}>
                            <ManaCost value={`{${card.color}}`.repeat(card.wanted)} className={"shrink-0"} />
                            <span className={"flex min-w-0 flex-1 flex-col"}>
                                <Strong className={"truncate text-xs"} title={card.name}>
                                    {card.name}
                                </Strong>
                                <span className={"text-[11px]/4 text-zinc-500 dark:text-zinc-400"}>
                                    {t("label.support-detail", { turn: card.turn, sources: card.sources })}
                                </span>
                            </span>
                            <Strong className={"shrink-0 text-xs text-amber-700 tabular-nums dark:text-amber-300"}>
                                {formatChance(card.chance, language)}
                            </Strong>
                        </li>
                    ))}
                </StatList>
            )}
        </StatPanel>
    );
}
