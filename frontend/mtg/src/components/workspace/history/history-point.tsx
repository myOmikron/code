import { ArrowLeftIcon, ArrowUturnLeftIcon } from "@heroicons/react/20/solid";
import { useQuery } from "@tanstack/react-query";
import { Badge, Button, ConfirmDialog, Heading, Skeleton, Strong, Subheading, Text, notify } from "components";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { DeckPointEntryResponse, DeckSettingsResponse } from "src/api/generated";
import { DeckChangeBody, settingsFields, useFieldWords } from "src/components/deck-history-list";
import { ZONE_ORDER, useDeckLabels } from "src/components/deck-labels";
import { CheckpointForm } from "src/components/workspace/history/checkpoint-form";
import { TabUnreadable } from "src/components/workspace/tab-unreadable";
import { useKeepTab, useTabShown } from "src/context/workspace-context";
import { formatDateTime } from "src/utils/format";
import { deckPointQuery } from "src/workspace/deck/deck-queries";
import type { OwnerActions } from "src/workspace/deck/deck-store";
import type { SubjectRef } from "src/workspace/subjects";

/** The properties for {@link HistoryPoint} */
export type HistoryPointProps = {
    /** The deck */
    deck: SubjectRef;
    /** What only its owner may do */
    own: OwnerActions;
    /** The Deck change right after which the deck is shown */
    change: string;
    /** The name typed for its Deck checkpoint and not saved, `undefined` for none */
    typed: string | undefined;
    /** Keeps a typed name, `null` once there is nothing to save */
    onType: (name: string | null) => void;
    /** Goes back to the Deck history */
    onLeave: () => void;
};

/**
 * A deck as it was at a point of its Deck history, to read, with the way back to it
 *
 * @returns the point
 */
export function HistoryPoint({ deck, own, change, typed, onType, onLeave }: HistoryPointProps) {
    const [t] = useTranslation("deck");
    const keep = useKeepTab();
    const [confirming, setConfirming] = useState(false);
    const query = useQuery({ ...deckPointQuery(deck, change), enabled: useTabShown() });

    const back = (
        <Button plain={true} onClick={onLeave}>
            <ArrowLeftIcon />
            {t("button.history-back")}
        </Button>
    );
    if (query.data === undefined) {
        return (
            <div className={"flex flex-col items-start gap-3 p-4"} aria-busy={query.isPending}>
                {back}
                {query.isError ? <TabUnreadable onRetry={() => void query.refetch()} /> : <Skeleton variant={"card"} />}
            </div>
        );
    }

    const point = query.data;
    const date = formatDateTime(point.change.changed_at);
    const reset = async () => {
        keep();
        setConfirming(false);
        if (!(await own.resetTo(change))) return;
        notify.success(t("toast.history-reset"));
        onLeave();
    };

    return (
        <div className={"flex flex-col gap-6 p-4"}>
            <div className={"flex flex-col items-start gap-3"}>
                {back}
                <Heading level={2}>{t("heading.history-point", { date })}</Heading>
                <Text>{t("description.history-point")}</Text>
                <Button color={"blue"} onClick={() => setConfirming(true)}>
                    <ArrowUturnLeftIcon />
                    {t("button.history-reset")}
                </Button>
            </div>

            <section className={"flex flex-col gap-2"}>
                <Subheading level={3}>{t("heading.history-point-change")}</Subheading>
                <DeckChangeBody change={point.change} />
                <CheckpointForm own={own} change={point.change} typed={typed} onType={onType} />
            </section>

            <PointEntries entries={point.entries} />
            <PointSettings settings={point.settings} />

            <ConfirmDialog
                open={confirming}
                onClose={() => setConfirming(false)}
                onConfirm={reset}
                title={t("heading.history-reset-confirm")}
                description={t("description.history-reset-confirm", { date })}
                confirmLabel={t("button.history-reset")}
                confirmColor={"blue"}
            />
        </div>
    );
}

/** The properties for {@link PointEntries} */
type PointEntriesProps = {
    /** The Deck entries the deck held */
    entries: Array<DeckPointEntryResponse>;
};

/**
 * The decklist at the point, zone by zone, in as many columns as the Tab has room for
 *
 * @returns the section
 */
function PointEntries({ entries }: PointEntriesProps) {
    const [t] = useTranslation("deck");
    const labels = useDeckLabels();
    const zones = ZONE_ORDER.map((zone) => ({
        zone,
        held: entries.filter((entry) => entry.zone === zone),
    })).filter(({ held }) => held.length > 0);

    return (
        <section className={"flex flex-col gap-3"}>
            <Subheading level={3}>{t("heading.history-point-cards")}</Subheading>
            {zones.length === 0 && <Text>{t("label.history-point-empty")}</Text>}
            {zones.map(({ zone, held }) => (
                <div key={zone} className={"flex flex-col gap-1"}>
                    <Strong>
                        {t("label.history-point-zone", {
                            zone: labels.zone(zone),
                            count: held.reduce((sum, entry) => sum + entry.quantity, 0),
                        })}
                    </Strong>
                    <ul className={"columns-[14rem] gap-6"}>
                        {held.map((entry) => (
                            <li
                                key={`${entry.printing}-${entry.foil}`}
                                className={"flex break-inside-avoid items-center gap-2 py-0.5"}
                            >
                                <Text className={"min-w-0"}>
                                    {t("label.history-point-line", {
                                        quantity: entry.quantity,
                                        name: entry.name ?? t("label.unknown-printing"),
                                    })}
                                </Text>
                                {entry.foil && <Badge color={"amber"}>{t("label.foil")}</Badge>}
                            </li>
                        ))}
                    </ul>
                </div>
            ))}
        </section>
    );
}

/** The properties for {@link PointSettings} */
type PointSettingsProps = {
    /** The recorded deck fields */
    settings: DeckSettingsResponse;
};

/**
 * The deck fields as they were at the point
 *
 * @returns the section
 */
function PointSettings({ settings }: PointSettingsProps) {
    const [t] = useTranslation("deck");
    const words = useFieldWords();

    return (
        <section className={"flex flex-col gap-2"}>
            <Subheading level={3}>{t("heading.history-point-settings")}</Subheading>
            <dl className={"grid grid-cols-[repeat(auto-fill,minmax(min(100%,12rem),1fr))] gap-x-6 gap-y-3 text-sm/6"}>
                {settingsFields(settings).map((field) => {
                    const [term, , value] = words(field);
                    return (
                        <div key={field.field} className={"min-w-0"}>
                            <dt className={"text-zinc-500 dark:text-zinc-400"}>{term}</dt>
                            <dd className={"break-words whitespace-pre-line text-zinc-950 dark:text-white"}>{value}</dd>
                        </div>
                    );
                })}
            </dl>
        </section>
    );
}
