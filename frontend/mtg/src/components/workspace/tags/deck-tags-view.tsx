import { Button } from "components";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useDeckActions } from "src/components/workspace/deck/use-deck-actions";
import type { ReadyDeck } from "src/components/workspace/deck/use-open-deck";
import { DeckTagCards } from "src/components/workspace/tags/deck-tag-cards";
import { TagBoard } from "src/components/workspace/tags/tag-board";
import { TagManager } from "src/components/workspace/tags/tag-manager";
import { MANAGING_TAGS } from "src/components/workspace/tags/use-manage-tags";
import { useTagEditing } from "src/components/workspace/tags/use-tag-editing";
import { useTagFilter } from "src/components/workspace/tags/use-tag-filter";
import { useTabView } from "src/context/workspace-context";
import { tagWritable } from "src/utils/deck-rights";
import { tagCounts } from "src/workspace/tag-filter";

/** The properties for {@link DeckTagsView} */
export type DeckTagsViewProps = {
    /** The deck */
    open: ReadyDeck;
};

/**
 * The tags of a deck with their numbers of cards, which filter its cards Tabs and take its cards;
 * the way to change the tags is there for whoever may
 *
 * @returns the tags
 */
export function DeckTagsView({ open }: DeckTagsViewProps) {
    const { cards, ref, rights, tags } = open;
    const [t] = useTranslation("deck");
    const [tg] = useTranslation();
    const actions = useDeckActions(open);
    const filtering = useTagFilter(ref, tags);
    const onEditing = useTagEditing();
    const [managing, setManaging] = useTabView(MANAGING_TAGS, false);
    const counts = useMemo(() => tagCounts(cards), [cards]);
    if (managing && actions !== null) {
        return (
            <TagManager
                tags={tags}
                scope={rights.globalTags ? "both" : "local"}
                onCreate={actions.createTags}
                onUpdate={actions.updateTag}
                onDelete={actions.deleteTag}
                onEditing={onEditing}
                onClose={() => setManaging(false)}
            />
        );
    }
    return (
        <TagBoard
            subject={ref}
            groups={[
                { heading: t("label.tag-scope-deck"), tags: tags.filter((tag) => tag.deck != null) },
                { heading: t("label.tag-scope-global"), tags: tags.filter((tag) => tag.deck == null) },
            ]}
            counts={counts}
            filtering={filtering}
            writable={(tag) => tagWritable(rights, tag)}
            editable={rights.edit}
            cardsOf={(column) => <DeckTagCards open={open} {...column} />}
            manage={
                actions !== null && (
                    <Button outline onClick={() => setManaging(true)}>
                        {tg("button.manage-tags")}
                    </Button>
                )
            }
        />
    );
}
