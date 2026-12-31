import { ArrowTopRightOnSquareIcon } from "@heroicons/react/16/solid";
import { useQuery } from "@tanstack/react-query";
import { Button, Heading, Skeleton, Text } from "components";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Api } from "src/api/api";
import { useDeckLabels } from "src/components/deck-labels";
import { TabScroll } from "src/components/workspace/tab-scroll";
import { useDescribeSubject, useTabGone, useTabId, useTabSubject, useWorkspace } from "src/context/workspace-context";
import { WORKSPACE_KEY } from "src/workspace/queries";

/**
 * The cards of a deck. Until #772 it only says which deck it is and leads to the Classic page.
 *
 * @returns the view
 */
export function DeckCardsTab() {
    const [t] = useTranslation("workspace");
    const { store, url } = useWorkspace();
    const id = useTabId();
    const subject = useTabSubject();
    const gone = useTabGone();
    const labels = useDeckLabels();
    const deckUuid = subject?.id ?? "";
    const { data: deck } = useQuery({
        queryKey: [WORKSPACE_KEY, "deck", deckUuid],
        queryFn: async () => Api.decks.getIfThere(deckUuid),
        enabled: subject !== null,
    });

    useEffect(() => {
        if (deck === null) gone();
    }, [deck, gone]);
    useDescribeSubject(subject, deck?.name ?? null, deck?.role ?? undefined);

    if (deck === undefined || deck === null) {
        return (
            <div className={"p-4"} aria-busy={true}>
                <Skeleton variant={"card"} />
            </div>
        );
    }
    return (
        <TabScroll>
            <div className={"flex max-w-3xl flex-col items-start gap-4 p-4 @xl:p-8"}>
                <div>
                    <Heading>{deck.name}</Heading>
                    <Text>{labels.format(deck.format)}</Text>
                </div>
                {deck.description != null && <Text className={"whitespace-pre-line"}>{deck.description}</Text>}
                <Text>{t("description.deck-cards-missing")}</Text>
                <Button outline={true} onClick={() => url.openClassic(store.hrefOf(id) ?? "/decks")}>
                    <ArrowTopRightOnSquareIcon />
                    {t("button.open-classic")}
                </Button>
            </div>
        </TabScroll>
    );
}
