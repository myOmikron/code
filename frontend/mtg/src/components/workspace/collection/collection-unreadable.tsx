import { useTranslation } from "react-i18next";
import { TabUnreadable } from "src/components/workspace/tab-unreadable";

/** The properties for {@link CollectionUnreadable} */
export type CollectionUnreadableProps = {
    /** Whether it is the list of collections, not one of them */
    list?: boolean;
    /** Reads it again */
    onRetry: () => void;
};

/**
 * What stands in for a collection or the list of them when it could not be read
 *
 * @returns the message with another try
 */
export function CollectionUnreadable({ list = false, onRetry }: CollectionUnreadableProps) {
    const [t] = useTranslation("workspace-collections");
    return (
        <TabUnreadable
            title={list ? t("heading.collections-unreadable") : t("heading.collection-unreadable")}
            onRetry={onRetry}
        />
    );
}
