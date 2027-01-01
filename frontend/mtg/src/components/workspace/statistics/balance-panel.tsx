import { useQuery } from "@tanstack/react-query";
import { Badge } from "components";
import { useMemo, useRef } from "react";
import { useTranslation } from "react-i18next";
import type { ResourceBalance } from "src/api/graph-generated";
import { BalanceCardCount, balanceCount } from "src/components/deck-resource-balance";
import type { ReadyDeck } from "src/components/workspace/deck/use-open-deck";
import { StatPanel } from "src/components/workspace/statistics/stat-panel";
import { useStatPlace } from "src/components/workspace/statistics/stat-sections";
import { useFittingRows } from "src/components/workspace/statistics/use-fitting-rows";
import { advisorDeck, bracketSpeed } from "src/utils/deck-advisor";
import { deckTarget } from "src/utils/deck-rules";
import { resourceLabel } from "src/utils/graph-vocabulary";
import { useAdvisorSettings } from "src/utils/use-advisor-settings";
import { useAppLanguage } from "src/utils/use-app-language";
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
    const flat = useStatPlace().shape === "flat";
    const formats = useQuery(deckRulesQuery).data?.formats;
    const rules = formats?.find((format) => format.slug === deck.format);
    const target = deckTarget(deck, rules);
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

    return (
        <StatPanel title={t("heading.balance")} hint={t("description.balance")} busy={analysis.stale}>
            {flat ? <FlatBalance rows={balance} /> : <BalanceTable rows={balance} />}
        </StatPanel>
    );
}

/** The height of a row in a flat Tab with the line above it, in pixels */
const ROW = 27;

/** The height of the head of the table in a flat Tab, in pixels */
const HEAD = 20;

/** The properties for {@link BalanceTable} */
type BalanceTableProps = {
    /** The resources */
    rows: Array<ResourceBalance>;
};

/**
 * The resources in as many tables as the height asks for
 *
 * @returns the tables side by side
 */
function FlatBalance({ rows }: BalanceTableProps) {
    const area = useRef<HTMLDivElement>(null);
    const fitting = useFittingRows(area, ROW, HEAD);
    const parts = Array.from({ length: Math.ceil(rows.length / fitting) }, (_, part) =>
        rows.slice(part * fitting, (part + 1) * fitting),
    );
    return (
        <div ref={area} className={"flex min-h-0 flex-1 items-start gap-6"}>
            {parts.map((part) => (
                <div key={part[0]?.resource} className={"w-80 shrink-0"}>
                    <BalanceTable rows={part} />
                </div>
            ))}
        </div>
    );
}

/**
 * What the deck produces against what it wants
 *
 * @returns the table
 */
function BalanceTable({ rows }: BalanceTableProps) {
    const [t] = useTranslation("deck");
    const language = useAppLanguage();
    const heading = "pb-1 pl-2 text-right font-normal text-zinc-500 dark:text-zinc-400";
    const cell = "py-1 pl-2 text-right tabular-nums";
    return (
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
                {rows.map((row) => {
                    const resource = resourceLabel(row.resource);
                    return (
                        <tr key={row.resource} className={"in-data-[shape=flat]:h-[1.6875rem]"}>
                            <th scope={"row"} className={"py-1 text-left font-medium"}>
                                <span
                                    className={
                                        "flex flex-wrap items-center gap-x-2 in-data-[shape=flat]:flex-nowrap in-data-[shape=flat]:whitespace-nowrap"
                                    }
                                >
                                    {resource}
                                    {row.from_commander === true && (
                                        <Badge color={"lime"}>{t("label.from-commander")}</Badge>
                                    )}
                                </span>
                            </th>
                            <td className={cell}>
                                <BalanceCardCount
                                    count={balanceCount(row.produced, language)}
                                    cards={row.produced_cards ?? []}
                                    label={t("accessibility.balance-produced-cards", { resource })}
                                />
                            </td>
                            <td className={cell}>
                                <BalanceCardCount
                                    count={balanceCount(row.wanted, language)}
                                    cards={row.wanted_cards ?? []}
                                    label={t("accessibility.balance-wanted-cards", { resource })}
                                />
                            </td>
                            <td className={cell}>{`${row.gap > 0 ? "+" : ""}${balanceCount(row.gap, language)}`}</td>
                        </tr>
                    );
                })}
            </tbody>
        </table>
    );
}
