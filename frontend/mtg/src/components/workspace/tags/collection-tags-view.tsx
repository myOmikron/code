import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { useCardTags } from "src/components/workspace/collection/use-card-tags";
import type { ReadyCollection } from "src/components/workspace/collection/use-open-collection";
import { TabLoading } from "src/components/workspace/tab-loading";
import { TabUnreadable } from "src/components/workspace/tab-unreadable";
import { TabTagsManager } from "src/components/workspace/tags/tab-tags-manager";
import { useTagEditing } from "src/components/workspace/tags/use-tag-editing";
import { useTabShown } from "src/context/workspace-context";
import { tagsQuery } from "src/workspace/collection/collection-queries";

/** The properties for {@link CollectionTagsView} */
export type CollectionTagsViewProps = {
    /** The collection */
    open: ReadyCollection;
};

/**
 * The Global tags, the only ones a collection has, to change
 *
 * @returns the tags
 */
export function CollectionTagsView({ open }: CollectionTagsViewProps) {
    const [t] = useTranslation("workspace-collections");
    const editing = useTagEditing(open.ref);
    const { tags, ...actions } = useCardTags();
    const { data, isError, refetch } = useQuery({ ...tagsQuery, enabled: useTabShown() });
    if (data === undefined) {
        return isError ? (
            <TabUnreadable title={t("heading.tags-unreadable")} onRetry={() => void refetch()} />
        ) : (
            <TabLoading />
        );
    }
    return <TabTagsManager name={open.collection.name} editing={editing} tags={tags} scope={"global"} {...actions} />;
}
