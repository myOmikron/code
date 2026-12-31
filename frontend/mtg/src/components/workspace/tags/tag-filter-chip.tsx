import { useTranslation } from "react-i18next";
import type { DeckTagResponse } from "src/api/generated";
import { DeckTagMarker } from "src/components/deck-tag-marker";
import { FilterChip } from "src/components/workspace/filter-chip";
import type { TagFiltering } from "src/components/workspace/tags/use-tag-filter";
import { UNTAGGED } from "src/utils/deck-stats";

/** The properties for {@link TagFilterChip} */
export type TagFilterChipProps = {
    /** The filter of the deck or collection */
    filtering: TagFiltering;
    /** The tags it has */
    tags: Array<DeckTagResponse>;
};

/**
 * Names the tags whose cards show, with one click to show every card again
 *
 * @returns the chip, nothing while no tag is chosen or none of them is known yet
 */
export function TagFilterChip({ filtering, tags }: TagFilterChipProps) {
    const [t] = useTranslation("deck");
    const { chosen, clear } = filtering;
    const marked = tags.filter((tag) => chosen.includes(tag.uuid));
    const names = [...marked.map((tag) => tag.name), ...(chosen.includes(UNTAGGED) ? [t("label.untagged")] : [])].join(
        ", ",
    );
    if (names === "") return null;
    return (
        <FilterChip clearLabel={t("button.clear-tag-filter")} onClear={clear}>
            {marked.length > 0 && (
                <span className={"flex shrink-0 -space-x-1"}>
                    {marked.map((tag) => (
                        <DeckTagMarker key={tag.uuid} color={tag.color} icon={tag.icon} size={"sm"} />
                    ))}
                </span>
            )}
            <span className={"truncate"} title={names}>
                {names}
            </span>
        </FilterChip>
    );
}
