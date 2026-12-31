import { Strong, Text } from "components";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { DeckTagResponse } from "src/api/generated";
import { DeckTagMarker } from "src/components/deck-tag-marker";
import { DeckTagsManager } from "src/components/deck-tags-manager";
import { NoActiveDeck } from "src/components/workspace/deck/no-active-deck";
import { TabDeckView } from "src/components/workspace/deck/tab-deck-view";
import { useDeckActions } from "src/components/workspace/deck/use-deck-actions";
import { useTabDeck } from "src/components/workspace/deck/use-open-deck";
import type { ReadyDeck } from "src/components/workspace/deck/use-open-deck";
import { TabScroll } from "src/components/workspace/tab-scroll";
import { TabSubjectLine } from "src/components/workspace/tab-subject-line";
import { useKeepSubject, useTabAutoFocus, useTabView, useUnsavedInput } from "src/context/workspace-context";

/**
 * The tags of the active deck, or of the one the Tab is bound to
 *
 * @returns the view
 */
export function DeckTagsTab() {
    const deck = useTabDeck();
    if (deck === null) return <NoActiveDeck />;
    return (
        <div className={"flex h-full flex-col"}>
            <TabSubjectLine />
            <TabScroll className={"flex-1"}>
                <div className={"p-4"}>
                    <TabDeckView deck={deck}>{(open) => <DeckTags open={open} />}</TabDeckView>
                </div>
            </TabScroll>
        </div>
    );
}

/** The properties for {@link DeckTags} */
type DeckTagsProps = {
    /** The deck */
    open: ReadyDeck;
};

/**
 * The tags of a deck: to change for whoever may, to look at for the others. While a tag is being
 * changed the Tab stays with its deck.
 *
 * @returns the tags
 */
function DeckTags({ open }: DeckTagsProps) {
    const { cards, deck, ref, rights, tags } = open;
    const [t] = useTranslation("workspace-cards");
    const actions = useDeckActions(open);
    const [draft, setDraft] = useTabView(`draft:${ref.id}`, "");
    const [editing, setEditing] = useState(false);
    const autoFocus = useTabAutoFocus();
    useUnsavedInput(editing || draft.trim() !== "");
    const held = useKeepSubject(editing);
    if (actions === null) return <TagList tags={tags} cards={cards} />;
    return (
        <>
            {held && (
                <Text role={"status"} className={"mb-4 text-xs"}>
                    {t("description.tags-tab-held", { name: deck.name })}
                </Text>
            )}
            <DeckTagsManager
                tags={tags}
                scope={rights.globalTags ? "both" : "local"}
                onCreate={actions.createTags}
                onUpdate={actions.updateTag}
                onDelete={actions.deleteTag}
                draft={draft}
                onDraft={setDraft}
                autoFocus={autoFocus}
                onEditing={setEditing}
            />
        </>
    );
}

/** The properties for {@link TagList} */
type TagListProps = Pick<ReadyDeck, "cards" | "tags">;

/**
 * The tags of a deck the reader only looks at, with how many of its cards carry each
 *
 * @returns the list
 */
function TagList({ tags, cards }: TagListProps) {
    const [t] = useTranslation("workspace-cards");
    if (tags.length === 0) return <Text>{t("description.deck-without-tags")}</Text>;
    const copies = (tag: DeckTagResponse) =>
        cards.filter((card) => card.tags.includes(tag.uuid)).reduce((sum, card) => sum + card.quantity, 0);
    return (
        <ul className={"flex flex-col divide-y divide-zinc-950/5 dark:divide-white/10"}>
            {tags.map((tag) => (
                <li key={tag.uuid} className={"flex items-center gap-3 py-2"}>
                    <DeckTagMarker color={tag.color} icon={tag.icon} size={"md"} />
                    <Strong className={"min-w-0 flex-1 truncate"}>{tag.name}</Strong>
                    <Text className={"text-xs! tabular-nums"}>
                        {t("description.deck-count", { count: copies(tag) })}
                    </Text>
                </li>
            ))}
        </ul>
    );
}
