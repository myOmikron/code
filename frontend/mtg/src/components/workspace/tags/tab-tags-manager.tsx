import { Text } from "components";
import { useTranslation } from "react-i18next";
import { DeckTagsManager } from "src/components/deck-tags-manager";
import type { DeckTagsManagerProps } from "src/components/deck-tags-manager";
import type { TagEditing } from "src/components/workspace/tags/use-tag-editing";

/** The properties for {@link TabTagsManager} */
export type TabTagsManagerProps = Pick<
    DeckTagsManagerProps,
    "tags" | "scope" | "onCreate" | "onUpdate" | "onDelete"
> & {
    /** What the deck or collection is called */
    name: string;
    /** What the Tab keeps while tags are written in it */
    editing: TagEditing;
};

/**
 * The tag manager in a Tab, which says so while the Tab does not follow
 *
 * @returns the manager
 */
export function TabTagsManager({ name, editing, ...tags }: TabTagsManagerProps) {
    const [t] = useTranslation("workspace-cards");
    return (
        <>
            {editing.held && (
                <Text role={"status"} className={"mb-4 text-xs"}>
                    {t("description.tags-tab-held", { name })}
                </Text>
            )}
            <DeckTagsManager {...tags} {...editing.manager} />
        </>
    );
}
