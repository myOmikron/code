import clsx from "clsx";
import { Text } from "components";
import { useTranslation } from "react-i18next";
import type { ReadyDeck } from "src/components/workspace/deck/use-open-deck";
import { HistoryList } from "src/components/workspace/history/history-list";
import { HistoryPoint } from "src/components/workspace/history/history-point";
import { TabScroll } from "src/components/workspace/tab-scroll";
import { useHoldSubject, useTabTail, useTabView, useUnsavedInput } from "src/context/workspace-context";
import type { OwnerActions } from "src/workspace/deck/deck-store";

/** The properties for {@link DeckHistoryView} */
export type DeckHistoryViewProps = {
    /** The deck */
    open: ReadyDeck;
    /** What only its owner may do */
    own: OwnerActions;
};

/**
 * The Deck history and the point of it that is looked at: side by side where the Tab is wide, one
 * after the other where it is narrow.
 *
 * @returns the view
 */
export function DeckHistoryView({ open, own }: DeckHistoryViewProps) {
    const { deck, ref } = open;
    const [t] = useTranslation("deck");
    const [tail, setTail] = useTabTail();
    const point = /^\/([^/?]+)/.exec(tail)?.[1] ?? null;
    const [names, setNames] = useTabView<Record<string, string>>(`checkpoints:${ref.id}`, {});
    const unsaved = Object.keys(names).length > 0;
    useUnsavedInput(unsaved);
    const held = useHoldSubject(unsaved);

    const type = (change: string, name: string | null) => {
        const { [change]: _, ...others } = names;
        setNames(name === null ? others : { ...others, [change]: name });
    };

    return (
        <div className={"flex h-full flex-col"}>
            {held && (
                <Text role={"status"} className={"border-b border-zinc-950/5 px-4 py-2 text-xs dark:border-white/10"}>
                    {t("description.history-tab-held", { name: deck.name })}
                </Text>
            )}
            <div className={"flex min-h-0 flex-1"}>
                <div
                    className={clsx(
                        "h-full min-w-0 flex-1",
                        point !== null &&
                            "hidden border-zinc-950/5 @3xl:block @3xl:max-w-80 @3xl:border-r @5xl:max-w-md dark:border-white/10",
                    )}
                >
                    <TabScroll name={"list"}>
                        <HistoryList
                            deck={ref}
                            shown={point}
                            drafts={names}
                            onShow={(change) => setTail(`/${change}`, true)}
                        />
                    </TabScroll>
                </div>
                {point !== null && (
                    <div className={"h-full min-w-0 flex-1 basis-0 @3xl:grow-2"}>
                        <TabScroll key={point} name={`point:${point}`}>
                            <HistoryPoint
                                key={point}
                                deck={ref}
                                own={own}
                                change={point}
                                typed={names[point]}
                                onType={(name) => type(point, name)}
                                onLeave={() => setTail("", true)}
                            />
                        </TabScroll>
                    </div>
                )}
            </div>
        </div>
    );
}
