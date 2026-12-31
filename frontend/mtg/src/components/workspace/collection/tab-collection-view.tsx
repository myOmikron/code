import { Square3Stack3DIcon } from "@heroicons/react/20/solid";
import { EmptyState, Skeleton } from "components";
import { Fragment } from "react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { CollectionUnreadable } from "src/components/workspace/collection/collection-unreadable";
import type { ReadyCollection, TabCollection } from "src/components/workspace/collection/use-open-collection";

/** @returns what stands in while something is read */
export function TabLoading() {
    return (
        <div className={"flex flex-col gap-3 p-4"} aria-busy={true}>
            <Skeleton variant={"text"} width={"40%"} />
            <Skeleton variant={"card"} />
        </div>
    );
}

/** The properties for {@link TabCollectionView} */
export type TabCollectionViewProps = {
    /** The collection of the Tab, `null` for none */
    tab: TabCollection | null;
    /** Shows the collection; the view starts afresh with another one */
    children: (open: ReadyCollection) => ReactNode;
};

/**
 * What a Tab shows of a collection, or what stands in while there is none, while it is read or
 * where it cannot be
 *
 * @returns the view
 */
export function TabCollectionView({ tab, children }: TabCollectionViewProps) {
    const [t] = useTranslation("workspace-collections");
    if (tab === null) {
        return (
            <EmptyState
                variant={"bare"}
                icon={<Square3Stack3DIcon />}
                title={t("heading.no-active-collection")}
                description={t("description.no-active-collection")}
            />
        );
    }
    if (tab.open !== null) return <Fragment key={tab.open.ref.id}>{children(tab.open)}</Fragment>;
    if (tab.failed) return <CollectionUnreadable onRetry={tab.reload} />;
    return <TabLoading />;
}
