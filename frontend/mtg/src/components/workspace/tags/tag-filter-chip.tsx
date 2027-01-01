import { useTranslation } from "react-i18next";
import type { DeckTagResponse } from "src/api/generated";
import { FilterChip } from "src/components/workspace/filter-chip";
import { TagMarkers } from "src/components/workspace/tags/tag-markers";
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
    const [tg] = useTranslation();
    const { chosen, clear } = filtering;
    const marked = tags.filter((tag) => chosen.includes(tag.uuid));
    const names = [...marked.map((tag) => tag.name), ...(chosen.includes(UNTAGGED) ? [tg("label.untagged")] : [])].join(
        ", ",
    );
    if (names === "") return null;
    return (
        <FilterChip clearLabel={tg("button.clear-tag-filter")} onClear={clear}>
            <TagMarkers tags={marked} />
            <span className={"truncate"} title={names}>
                {names}
            </span>
        </FilterChip>
    );
}
