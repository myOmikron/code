import { useQuery } from "@tanstack/react-query";
import { Button } from "components";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { DeckTagsDialog } from "src/components/deck-tags-dialog";
import { useCardTags } from "src/components/workspace/collection/use-card-tags";
import type { ReadyCollection } from "src/components/workspace/collection/use-open-collection";
import { TabLoading } from "src/components/workspace/tab-loading";
import { TabUnreadable } from "src/components/workspace/tab-unreadable";
import { CollectionTagCards } from "src/components/workspace/tags/collection-tag-cards";
import { TagBoard } from "src/components/workspace/tags/tag-board";
import { useTagEditing } from "src/components/workspace/tags/use-tag-editing";
import { useCollectionTagFilter } from "src/components/workspace/tags/use-tag-filter";
import { useTabShown } from "src/context/workspace-context";
import { collectionStatisticsQuery, tagsQuery } from "src/workspace/collection/collection-queries";

/** The properties for {@link CollectionTagsView} */
export type CollectionTagsViewProps = {
    /** The collection */
    open: ReadyCollection;
};

/**
 * The Global tags, the only ones a collection has, with their numbers of copies in it, which filter
 * its cards Tabs and take its cards
 *
 * @returns the tags
 */
export function CollectionTagsView({ open }: CollectionTagsViewProps) {
    const [t] = useTranslation("workspace-collections");
    const [tg] = useTranslation();
    const { tags, ...actions } = useCardTags();
    const filtering = useCollectionTagFilter(open.ref);
    const onEditing = useTagEditing();
    const [managing, setManaging] = useState(false);
    const shown = useTabShown();
    const known = useQuery({ ...tagsQuery, enabled: shown });
    const statistics = useQuery({ ...collectionStatisticsQuery(open.ref.id), enabled: shown });
    const counted = statistics.data?.tags;
    const counts = useMemo(
        () => counted && Object.fromEntries(counted.map(({ key, cards }) => [key, cards])),
        [counted],
    );
    const unread = [known, statistics].filter(({ data, isError }) => data === undefined && isError);
    if (unread.length > 0) {
        return (
            <TabUnreadable
                title={t("heading.tags-unreadable")}
                onRetry={() => {
                    for (const query of unread) void query.refetch();
                }}
            />
        );
    }
    if (known.data === undefined) return <TabLoading />;
    return (
        <>
            <TagBoard
                subject={open.ref}
                groups={[{ tags }]}
                counts={counts}
                filtering={filtering}
                writable={() => true}
                editable={true}
                cardsOf={(column) => <CollectionTagCards open={open} tags={tags} {...column} />}
                manage={
                    <Button outline onClick={() => setManaging(true)}>
                        {tg("button.manage-tags")}
                    </Button>
                }
            />
            <DeckTagsDialog
                open={managing}
                tags={tags}
                scope={"global"}
                {...actions}
                onEditing={onEditing}
                onClose={() => setManaging(false)}
            />
        </>
    );
}
