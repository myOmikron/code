import type { ListedTag } from "src/components/workspace/tags/tag-board";
import { TagButton } from "src/components/workspace/tags/tag-button";
import { useTagTarget } from "src/components/workspace/tags/use-tag-target";

/** The properties for {@link TagRow} */
export type TagRowProps = {
    /** The tag */
    listed: ListedTag;
};

/**
 * One tag to filter by and to drop cards on
 *
 * @returns the list item
 */
export function TagRow({ listed }: TagRowProps) {
    const { handlers, ...target } = useTagTarget(listed.place);
    return (
        <li {...handlers} className={"min-w-0"}>
            <TagButton listed={listed} target={target} />
        </li>
    );
}
