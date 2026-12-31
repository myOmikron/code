import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useCollectionTabs } from "src/components/workspace/collection/use-collection-tabs";
import type { ReadyCollection } from "src/components/workspace/collection/use-open-collection";
import { CollectionSections } from "src/components/workspace/statistics/collection-sections";
import { TabLoading } from "src/components/workspace/tab-loading";
import { TabUnreadable } from "src/components/workspace/tab-unreadable";
import { useTabShown } from "src/context/workspace-context";
import { statsFromResponse } from "src/utils/collection-stats";
import { collectionStatisticsQuery } from "src/workspace/collection/collection-queries";

/** The properties for {@link CollectionStatisticsView} */
export type CollectionStatisticsViewProps = {
    /** The collection */
    open: ReadyCollection;
};

/**
 * What a collection is made of, in numbers, in the shape of the Tab
 *
 * @returns the view
 */
export function CollectionStatisticsView({ open }: CollectionStatisticsViewProps) {
    const [t] = useTranslation("workspace-collections");
    useCollectionTabs(open.ref);
    const shown = useTabShown();
    const { data, isError, refetch } = useQuery({ ...collectionStatisticsQuery(open.ref.id), enabled: shown });
    const stats = useMemo(() => (data == null ? null : statsFromResponse(data)), [data]);

    if (stats !== null) return <CollectionSections stats={stats} />;
    if (isError) {
        return <TabUnreadable title={t("heading.collection-unreadable")} onRetry={() => void refetch()} />;
    }
    return <TabLoading />;
}
