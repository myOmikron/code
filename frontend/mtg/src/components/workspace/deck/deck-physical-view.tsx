import { useQuery } from "@tanstack/react-query";
import { Badge, Skeleton, Text } from "components";
import { useTranslation } from "react-i18next";
import { DeckPhysicalBody } from "src/components/deck-physical-dialog";
import { useDeckActions } from "src/components/workspace/deck/use-deck-actions";
import type { ReadyDeck } from "src/components/workspace/deck/use-open-deck";
import { usePhysicalDeck } from "src/components/workspace/deck/use-physical-deck";
import { TabScroll } from "src/components/workspace/tab-scroll";
import { TabUnreadable } from "src/components/workspace/tab-unreadable";
import { useEntryTouch } from "src/components/workspace/use-entry-touch";
import { useTabShown } from "src/context/workspace-context";
import { deviationCount } from "src/utils/deck-deviation";
import { deckDeviationQuery, deckSourcingQuery } from "src/workspace/deck/deck-queries";

/** The properties for {@link DeckPhysicalView} */
export type DeckPhysicalViewProps = {
    /** The deck */
    open: ReadyDeck;
};

/**
 * The Physical deck against the list: its Deviation, its worth, what is still to buy and what lies
 * in it without being on the list. Only the owner is offered to change something.
 *
 * @returns the view
 */
export function DeckPhysicalView({ open }: DeckPhysicalViewProps) {
    const { deck, cards, rights, ref } = open;
    const [t] = useTranslation("deck");
    const actions = useDeckActions(open);
    const physical = usePhysicalDeck(open, false);
    const deviations = physical.deviation === null ? 0 : deviationCount(physical.deviation);
    const known = physical.deviation !== null && (!rights.owner || physical.sourcing !== null);
    const shown = useTabShown();
    const touch = useEntryTouch(ref, (key) => {
        const found = [...cards, ...(physical.sourcing?.filed ?? [])].find(({ uuid }) => uuid === key);
        if (found !== undefined) return found;
        const off = physical.deviation?.not_on_list.find(({ printing }) => printing === key);
        return off === undefined ? null : { uuid: key, printing: off.printing };
    });
    const deviation = useQuery({ ...deckDeviationQuery(ref), enabled: shown });
    const sourcing = useQuery({ ...deckSourcingQuery(ref), enabled: rights.owner && shown });

    if (!known && (deviation.isError || sourcing.isError)) {
        const retry = () => {
            void deviation.refetch();
            if (rights.owner) void sourcing.refetch();
        };
        return <TabUnreadable onRetry={retry} />;
    }
    return (
        <TabScroll>
            <div {...touch.handlers} className={"flex flex-col gap-5 p-4"}>
                <div className={"flex flex-col items-start gap-2"}>
                    {deviations > 0 && <Badge color={"amber"}>{t("label.deviation", { count: deviations })}</Badge>}
                    {physical.exists && deviations === 0 && <Badge color={"lime"}>{t("label.no-deviation")}</Badge>}
                    <Text className={"max-w-prose text-sm"}>
                        {rights.owner
                            ? t("description.physical-deck-dialog")
                            : t("description.physical-deck-read-only")}
                    </Text>
                </div>
                {known ? (
                    <DeckPhysicalBody
                        deck={{ uuid: ref.id, name: deck.name }}
                        cards={cards}
                        owner={rights.owner}
                        wording={{
                            offTheListHeading: t("heading.off-the-list"),
                            offTheListDescription: t("description.off-the-list"),
                        }}
                        physical={physical}
                        onChanged={async () => actions?.refresh()}
                    />
                ) : (
                    <Skeleton variant={"card"} />
                )}
            </div>
        </TabScroll>
    );
}
