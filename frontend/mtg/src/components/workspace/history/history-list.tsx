import { useInfiniteQuery } from "@tanstack/react-query";
import clsx from "clsx";
import { Badge, Button, Skeleton } from "components";
import { useTranslation } from "react-i18next";
import type { DeckChangeResponse } from "src/api/generated";
import { CheckpointBadge, DeckChangeBody } from "src/components/deck-history-list";
import { TabUnreadable } from "src/components/workspace/tab-unreadable";
import { useTabShown } from "src/context/workspace-context";
import { formatDateTime } from "src/utils/format";
import { deckHistoryQuery } from "src/workspace/deck/deck-queries";
import type { SubjectRef } from "src/workspace/subjects";

/** The properties for {@link HistoryList} */
export type HistoryListProps = {
    /** The deck */
    deck: SubjectRef;
    /** The Deck change whose point is on show, `null` for none */
    shown: string | null;
    /** The names of Deck checkpoints that were typed and not saved, by Deck change */
    drafts: Record<string, string>;
    /** Shows the deck right after a Deck change */
    onShow: (change: string) => void;
};

/**
 * Every Deck change, newest first, read page by page
 *
 * @returns the list
 */
export function HistoryList({ deck, shown, drafts, onShow }: HistoryListProps) {
    const [t] = useTranslation("deck");
    const history = useInfiniteQuery({ ...deckHistoryQuery(deck), enabled: useTabShown() });

    if (history.data === undefined) {
        if (history.isError) return <TabUnreadable onRetry={() => void history.refetch()} />;
        return (
            <div className={"flex flex-col gap-3 p-4"} aria-busy={true}>
                <Skeleton variant={"text"} width={"60%"} />
                <Skeleton variant={"card"} />
            </div>
        );
    }
    const changes = history.data.pages.flatMap((page) => page.changes);
    return (
        <div className={"flex flex-col gap-4 pb-4"}>
            <ol className={"divide-y divide-zinc-950/5 dark:divide-white/5"}>
                {changes.map((change) => (
                    <HistoryRow
                        key={change.uuid}
                        change={change}
                        referenced={changes.find((other) => other.uuid === change.reference)}
                        shown={change.uuid === shown}
                        draft={change.uuid in drafts}
                        onShow={() => onShow(change.uuid)}
                    />
                ))}
            </ol>
            {history.hasNextPage && (
                <Button
                    outline={true}
                    className={"self-center"}
                    disabled={history.isFetchingNextPage}
                    onClick={() => void history.fetchNextPage()}
                >
                    {t("button.history-load-older")}
                </Button>
            )}
        </div>
    );
}

/** The properties for {@link HistoryRow} */
type HistoryRowProps = {
    /** The Deck change */
    change: DeckChangeResponse;
    /** The Deck change an undo, redo or reset refers to, when it is loaded */
    referenced?: DeckChangeResponse;
    /** Whether its point is on show */
    shown: boolean;
    /** Whether a name was typed for it and not saved */
    draft: boolean;
    /** Shows the deck right after it */
    onShow: () => void;
};

/**
 * One Deck change; its date leads to the deck right after it
 *
 * @returns the row
 */
function HistoryRow({ change, referenced, shown, draft, onShow }: HistoryRowProps) {
    const [t] = useTranslation("deck");
    return (
        <li
            data-change={change.uuid}
            className={clsx(
                "relative flex flex-col gap-1 border-l-3 px-4 py-3",
                shown
                    ? "border-l-(--color-brand-500) bg-zinc-950/3 dark:bg-white/5"
                    : change.checkpoint != null
                      ? "border-l-blue-500 bg-blue-50 dark:border-l-blue-400 dark:bg-blue-950/40"
                      : "border-l-transparent",
            )}
        >
            <span className={"flex flex-wrap items-center gap-2"}>
                <button
                    type={"button"}
                    aria-current={shown || undefined}
                    title={t("accessibility.history-view-point")}
                    onClick={onShow}
                    className={
                        "rounded text-xs/5 text-zinc-600 tabular-nums underline decoration-zinc-400/60 underline-offset-2 hover:text-lime-700 focus-visible:outline-2 focus-visible:outline-(--color-brand-500) dark:text-zinc-400 dark:hover:text-lime-300"
                    }
                >
                    {formatDateTime(change.changed_at)}
                    <span className={"sr-only"}> {t("accessibility.history-view-point")}</span>
                </button>
                {change.undone && <Badge color={"zinc"}>{t("label.history-undone")}</Badge>}
                {draft && <Badge color={"amber"}>{t("label.history-draft")}</Badge>}
            </span>
            <div className={clsx("flex min-w-0 flex-col gap-1", change.undone && "opacity-60")}>
                {change.checkpoint != null && <CheckpointBadge name={change.checkpoint} />}
                <DeckChangeBody change={change} referenced={referenced} />
            </div>
        </li>
    );
}
