import { Button, EmptyState } from "components";
import { useTranslation } from "react-i18next";

/** The properties for {@link TabUnreadable} */
export type TabUnreadableProps = {
    /** What could not be read, a deck unless said otherwise */
    title?: string;
    /** Reads it again */
    onRetry: () => void;
};

/**
 * What a Tab shows when something it needs could not be read
 *
 * @returns the message with another try
 */
export function TabUnreadable({ title, onRetry }: TabUnreadableProps) {
    const [t] = useTranslation("workspace");
    const [tg] = useTranslation();
    return (
        <EmptyState
            title={title ?? t("heading.deck-unreadable")}
            description={t("description.deck-unreadable")}
            action={
                <Button outline={true} onClick={onRetry}>
                    {tg("button.try-again")}
                </Button>
            }
        />
    );
}
