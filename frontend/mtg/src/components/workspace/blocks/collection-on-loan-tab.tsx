import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { CollectionOnLoan } from "src/components/collection-on-loan";
import { TabCollectionView } from "src/components/workspace/collection/tab-collection-view";
import { useCollectionTabs } from "src/components/workspace/collection/use-collection-tabs";
import { useTabCollection } from "src/components/workspace/collection/use-open-collection";
import type { ReadyCollection } from "src/components/workspace/collection/use-open-collection";
import { TabLoading } from "src/components/workspace/tab-loading";
import { TabScroll } from "src/components/workspace/tab-scroll";
import { TabSubjectLine } from "src/components/workspace/tab-subject-line";
import { TabUnreadable } from "src/components/workspace/tab-unreadable";
import { useTabShown } from "src/context/workspace-context";
import { collectionOnLoanQuery } from "src/workspace/collection/collection-queries";

/**
 * The cards of the active collection that are in Physical decks, or of the one the Tab is bound to
 *
 * @returns the view
 */
export function CollectionOnLoanTab() {
    return <TabCollectionView tab={useTabCollection()}>{(open) => <OnLoan open={open} />}</TabCollectionView>;
}

/** The properties for {@link OnLoan} */
type OnLoanProps = {
    /** The collection */
    open: ReadyCollection;
};

/**
 * What a collection lent to decks
 *
 * @returns the cards, by deck
 */
function OnLoan({ open }: OnLoanProps) {
    const [t] = useTranslation("workspace-collections");
    useCollectionTabs(open.ref);
    const shown = useTabShown();
    const { data, isError, refetch } = useQuery({ ...collectionOnLoanQuery(open.ref.id), enabled: shown });
    return (
        <div className={"flex h-full flex-col"}>
            <TabSubjectLine />
            <TabScroll className={"flex-1"}>
                {data != null ? (
                    <div className={"p-3 @xl:p-4"}>
                        <CollectionOnLoan loans={data} />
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
