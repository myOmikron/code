import { Strong } from "components";
import { useTranslation } from "react-i18next";
import type { DeckTagResponse, ListedEntryResponse } from "src/api/generated";
import { DeckTagBadge, DeckTagPicker } from "src/components/deck-tag-picker";
import { useCardTags } from "src/components/workspace/collection/use-card-tags";
import { useManageTags } from "src/components/workspace/tags/use-manage-tags";

/** The properties for {@link StackTags} */
export type StackTagsProps = {
    /** The stack */
    entry: ListedEntryResponse;
    /** Puts a tag on the card or takes it off */
    onToggle: (tag: DeckTagResponse, on: boolean) => void;
};

/**
 * The card-wide tags of a stack's card, with the way to change them
 *
 * @returns the tags
 */
export function StackTags({ entry, onToggle }: StackTagsProps) {
    const [t] = useTranslation("collection");
    const { tags } = useCardTags();
    const manageTags = useManageTags();
    return (
        <div data-card-tags={true} className={"flex flex-col gap-2"}>
            <Strong className={"text-xs"}>{t("label.tags")}</Strong>
            <div className={"flex flex-wrap items-center gap-1.5"}>
                {tags
                    .filter((tag) => entry.tags.includes(tag.uuid))
                    .map((tag) => (
                        <DeckTagBadge key={tag.uuid} tag={tag} />
                    ))}
                <DeckTagPicker tags={tags} assigned={entry.tags} onToggle={onToggle} onManage={manageTags} />
            </div>
        </div>
    );
}
