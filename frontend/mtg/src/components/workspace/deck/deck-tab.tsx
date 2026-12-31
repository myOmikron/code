import { LockClosedIcon, RectangleStackIcon } from "@heroicons/react/20/solid";
import { EmptyState, Skeleton } from "components";
import { Fragment } from "react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useTabDeck } from "src/components/workspace/deck/use-open-deck";
import type { ReadyDeck } from "src/components/workspace/deck/use-open-deck";
import { TabUnreadable } from "src/components/workspace/tab-unreadable";
import type { DeckRights } from "src/utils/deck-rights";
import { deckKey } from "src/workspace/deck/deck-key";

/** The properties for {@link DeckTab} */
export type DeckTabProps = {
    /** The right on the deck the view needs, left out where everyone who sees the deck may see it */
    needs?: keyof DeckRights;
    /** The view of the open deck; it starts afresh with another deck */
    children: (open: ReadyDeck) => ReactNode;
};

/**
 * What every Tab of a deck beside its cards has in common: it opens the deck the Tab shows, and
 * says so where there is none, where it cannot be read or where the reader may not see this view.
 *
 * @returns the view, or what stands in for it
 */
export function DeckTab({ needs, children }: DeckTabProps) {
    const [t] = useTranslation("workspace");
    const deck = useTabDeck();

    if (deck === null) {
        return (
            <EmptyState
                variant={"bare"}
                icon={<RectangleStackIcon />}
                title={t("heading.no-active-deck")}
                description={t("description.no-active-deck")}
            />
        );
    }
    if (deck.state.status === "ready") {
        if (needs !== undefined && !deck.state.rights[needs]) {
            return (
                <EmptyState
                    variant={"bare"}
                    icon={<LockClosedIcon />}
                    title={t("heading.deck-not-allowed", { name: deck.state.deck.name })}
                    description={
                        needs === "owner" ? t("description.deck-owner-only") : t("description.deck-editor-only")
                    }
                />
            );
        }
        return <Fragment key={deckKey(deck.ref)}>{children({ ...deck.state, ref: deck.ref })}</Fragment>;
    }
    if (deck.state.status === "failed") {
        return <TabUnreadable onRetry={() => void deck.reload()} />;
    }
    return (
        <div className={"flex flex-col gap-3 p-4"} aria-busy={true}>
            <Skeleton variant={"text"} width={"40%"} />
            <Skeleton variant={"card"} />
        </div>
    );
}
