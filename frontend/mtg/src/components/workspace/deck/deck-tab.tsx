import { LockClosedIcon } from "@heroicons/react/20/solid";
import { EmptyState } from "components";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { TabDeckView } from "src/components/workspace/deck/tab-deck-view";
import { useTabDeck } from "src/components/workspace/deck/use-open-deck";
import type { ReadyDeck } from "src/components/workspace/deck/use-open-deck";
import type { DeckRights } from "src/utils/deck-rights";

/** The properties for {@link DeckTab} */
export type DeckTabProps = {
    /** The right on the deck the view needs, left out where everyone who sees the deck may see it */
    needs?: keyof DeckRights;
    /** The view of the open deck; it starts afresh with another deck */
    children: (open: ReadyDeck) => ReactNode;
};

/**
 * A Tab that shows one deck: it opens the deck, and says so where there is none, where it cannot be
 * read or where the reader may not see this view.
 *
 * @returns the view, or what stands in for it
 */
export function DeckTab({ needs, children }: DeckTabProps) {
    const [t] = useTranslation("workspace");
    return (
        <TabDeckView deck={useTabDeck()}>
            {(open) =>
                needs === undefined || open.rights[needs] ? (
                    children(open)
                ) : (
                    <EmptyState
                        variant={"bare"}
                        icon={<LockClosedIcon />}
                        title={t("heading.deck-not-allowed", { name: open.deck.name })}
                        description={
                            needs === "owner" ? t("description.deck-owner-only") : t("description.deck-editor-only")
                        }
                    />
                )
            }
        </TabDeckView>
    );
}
