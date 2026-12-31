import { Strong, Text } from "components";
import { useTranslation } from "react-i18next";
import type { DeckTagResponse } from "src/api/generated";
import { DeckTagMarker } from "src/components/deck-tag-marker";
import { useDeckActions } from "src/components/workspace/deck/use-deck-actions";
import type { ReadyDeck } from "src/components/workspace/deck/use-open-deck";
import { TabTagsManager } from "src/components/workspace/tags/tab-tags-manager";
import { useTagEditing } from "src/components/workspace/tags/use-tag-editing";

/** The properties for {@link DeckTagsView} */
export type DeckTagsViewProps = {
    /** The deck */
    open: ReadyDeck;
};

/**
 * The tags of a deck: to change for whoever may, to look at for the others
 *
 * @returns the tags
 */
export function DeckTagsView({ open }: DeckTagsViewProps) {
    const { cards, deck, ref, rights, tags } = open;
    const actions = useDeckActions(open);
    const editing = useTagEditing(ref);
    if (actions === null) return <TagList tags={tags} cards={cards} />;
    return (
        <TabTagsManager
            name={deck.name}
            editing={editing}
            tags={tags}
            scope={rights.globalTags ? "both" : "local"}
            onCreate={actions.createTags}
            onUpdate={actions.updateTag}
            onDelete={actions.deleteTag}
        />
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
