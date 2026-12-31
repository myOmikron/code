import { useQuery } from "@tanstack/react-query";
import { Badge } from "components";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { BalanceCardCount, balanceCount } from "src/components/deck-resource-balance";
import type { ReadyDeck } from "src/components/workspace/deck/use-open-deck";
import { StatPanel } from "src/components/workspace/statistics/stat-panel";
import { advisorDeck, bracketSpeed } from "src/utils/deck-advisor";
import { deckRuleZero } from "src/utils/deck-rules";
import { resourceLabel } from "src/utils/graph-vocabulary";
import { useAdvisorSettings } from "src/utils/use-advisor-settings";
import { useDeckAnalysis } from "src/utils/use-deck-analysis";
import { deckRulesQuery } from "src/workspace/queries";

/** The properties for {@link BalancePanel} */
export type BalancePanelProps = {
    /** The deck */
    open: ReadyDeck;
};

/**
 * What a Commander deck produces against what it wants, per resource. It comes from the advisor,
 * and stays away while that has no answer.
 *
 * @returns the panel, or nothing
 */
export function BalancePanel({ open }: BalancePanelProps) {
    const { cards, deck, ref } = open;
    const [t] = useTranslation("deck");
    const formats = useQuery(deckRulesQuery).data?.formats;
    const rules = formats?.find((format) => format.slug === deck.format);
    const target = deckRuleZero(deck).deckSize ?? rules?.deck_size.cards ?? null;
    const advisor = useMemo(
        () => advisorDeck(cards, { allowedColorIdentity: deck.allowed_color_identity, targetSize: target }),
        [cards, deck.allowed_color_identity, target],
    );
    const { settings, ready } = useAdvisorSettings(ref.id);
    const analysis = useDeckAnalysis(
        advisor,
        bracketSpeed(deck.bracket),
        deck.format === "commander" && ready && formats !== undefined,
        settings.targets,
    );
    const balance = analysis.data?.balance ?? [];
    if (balance.length === 0) return null;

    const heading = "pb-1 pl-2 text-right font-normal text-zinc-500 dark:text-zinc-400";
    const cell = "py-1 pl-2 text-right tabular-nums";
    return (
        <StatPanel title={t("heading.balance")} hint={t("description.balance")} busy={analysis.stale}>
            <table className={"w-full text-xs text-zinc-950 dark:text-white"}>
                <thead>
                    <tr>
                        <th scope={"col"} className={"pb-1 text-left font-normal text-zinc-500 dark:text-zinc-400"}>
                            {t("label.resource")}
                        </th>
                        <th scope={"col"} className={heading}>
                            {t("label.produced")}
                        </th>
                        <th scope={"col"} className={heading}>
                            {t("label.wanted")}
                        </th>
                        <th scope={"col"} className={heading}>
                            {t("label.gap")}
                        </th>
                    </tr>
                </thead>
                <tbody className={"divide-y divide-zinc-950/5 dark:divide-white/5"}>
                    {balance.map((row) => {
                        const resource = resourceLabel(row.resource);
                        return (
                            <tr key={row.resource}>
                                <th scope={"row"} className={"py-1 text-left font-medium"}>
                                    <span className={"flex flex-wrap items-center gap-x-2"}>
                                        {resource}
                                        {row.from_commander === true && (
                                            <Badge color={"lime"}>{t("label.from-commander")}</Badge>
                                        )}
                                    </span>
                                </th>
                                <td className={cell}>
                                    <BalanceCardCount
                                        count={balanceCount(row.produced)}
                                        cards={row.produced_cards ?? []}
                                        label={t("accessibility.balance-produced-cards", { resource })}
                                    />
                                </td>
                                <td className={cell}>
                                    <BalanceCardCount
                                        count={balanceCount(row.wanted)}
                                        cards={row.wanted_cards ?? []}
                                        label={t("accessibility.balance-wanted-cards", { resource })}
                                    />
                                </td>
                                <td className={cell}>{`${row.gap > 0 ? "+" : ""}${balanceCount(row.gap)}`}</td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </StatPanel>
    );
}
