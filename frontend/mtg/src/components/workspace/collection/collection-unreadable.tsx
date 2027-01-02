import { useTranslation } from "react-i18next";
import { TabUnreadable } from "src/components/workspace/tab-unreadable";

/** The properties for {@link CollectionUnreadable} */
export type CollectionUnreadableProps = {
    /** Reads it again */
    onRetry: () => void;
};

/**
 * What stands in for a collection when it could not be read
 *
 * @returns the message with another try
 */
export function CollectionUnreadable({ onRetry }: CollectionUnreadableProps) {
    const [t] = useTranslation("workspace-collections");
    return <TabUnreadable title={t("heading.collection-unreadable")} onRetry={onRetry} />;
}
