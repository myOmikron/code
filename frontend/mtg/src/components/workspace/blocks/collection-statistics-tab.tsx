import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { CollectionStatistics } from "src/components/collection-statistics";
import { TabCollectionView } from "src/components/workspace/collection/tab-collection-view";
import { useCollectionTabs } from "src/components/workspace/collection/use-collection-tabs";
import { useTabCollection } from "src/components/workspace/collection/use-open-collection";
import type { ReadyCollection } from "src/components/workspace/collection/use-open-collection";
import { TabLoading } from "src/components/workspace/tab-loading";
import { TabScroll } from "src/components/workspace/tab-scroll";
import { TabSubjectLine } from "src/components/workspace/tab-subject-line";
import { TabUnreadable } from "src/components/workspace/tab-unreadable";
import { useTabShown } from "src/context/workspace-context";
import { statsFromResponse } from "src/utils/collection-stats";
import { collectionStatisticsQuery } from "src/workspace/collection/collection-queries";

/**
 * What the active collection is made of, in numbers, or the one the Tab is bound to
 *
 * @returns the view
 */
export function CollectionStatisticsTab() {
    return <TabCollectionView tab={useTabCollection()}>{(open) => <Statistics open={open} />}</TabCollectionView>;
}

/** The properties for {@link Statistics} */
type StatisticsProps = {
    /** The collection */
    open: ReadyCollection;
};

/**
 * The statistics of a collection
 *
 * @returns the statistics
 */
function Statistics({ open }: StatisticsProps) {
    const [t] = useTranslation("workspace-collections");
    useCollectionTabs(open.ref);
    const shown = useTabShown();
    const { data, isError, refetch } = useQuery({ ...collectionStatisticsQuery(open.ref.id), enabled: shown });
    const stats = useMemo(() => (data == null ? null : statsFromResponse(data)), [data]);
    return (
        <div className={"flex h-full flex-col"}>
            <TabSubjectLine />
            <TabScroll className={"flex-1"}>
                {stats !== null ? (
                    <div className={"p-3 @xl:p-4"}>
                        <CollectionStatistics stats={stats} />
                    </div>
                ) : isError ? (
                    <TabUnreadable title={t("heading.collection-unreadable")} onRetry={() => void refetch()} />
                ) : (
                    <TabLoading />
                )}
            </TabScroll>
        </div>
    );
}
