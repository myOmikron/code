import { Strong } from "components";
import { useRef } from "react";
import { useFittingRows } from "src/components/workspace/statistics/use-fitting-rows";
import { TabScroll } from "src/components/workspace/tab-scroll";
import type { ListedGroup, TagLayoutProps } from "src/components/workspace/tags/tag-board";
import { TagFilterBar } from "src/components/workspace/tags/tag-filter-bar";
import { TagRow } from "src/components/workspace/tags/tag-row";

/** The height of a tag with the gap below it, in pixels, also where a finger has to meet it */
const ROW = 44;

/** The width of a column of tags, in pixels */
const COLUMN = 224;

/**
 * The tags side by side in as many rows as fit, for a flat Tab
 *
 * @returns the tags, which scroll sideways, beside what can be done with them
 */
export function TagStrip(layout: TagLayoutProps) {
    const { groups, untagged } = layout;
    const headed = groups.some(({ heading }) => heading !== undefined);
    return (
        <div className={"flex h-full"}>
            <div className={"w-48 shrink-0 overflow-y-auto border-r border-zinc-950/5 p-3 dark:border-white/10"}>
                <TagFilterBar {...layout} upright={true} />
            </div>
            <TabScroll name={"flat"} sideways={true} className={"min-w-0 flex-1"}>
                <div className={"flex h-full divide-x divide-zinc-950/5 py-3 dark:divide-white/10"}>
                    {groups.map((group) => (
                        <StripGroup key={group.heading ?? ""} group={group} headed={headed} />
                    ))}
                    <StripGroup group={{ heading: undefined, tags: [untagged] }} headed={headed} />
                </div>
            </TabScroll>
        </div>
    );
}

/** The properties for {@link StripGroup} */
type StripGroupProps = {
    /** The tags */
    group: ListedGroup;
    /** Whether any of the groups has a heading, which this one then leaves room for */
    headed: boolean;
};

/**
 * Tags that belong together, in columns filled one after the other
 *
 * @returns the group
 */
function StripGroup({ group: { heading, tags }, headed }: StripGroupProps) {
    const area = useRef<HTMLUListElement>(null);
    const rows = useFittingRows(area, ROW);
    return (
        <section aria-label={heading} className={"flex h-full flex-col px-3"}>
            {headed && <Strong className={"h-7 shrink-0 px-2 text-xs"}>{heading}</Strong>}
            <ul
                ref={area}
                className={"grid min-h-0 flex-1 grid-flow-col content-start gap-x-2"}
                style={{
                    gridTemplateRows: `repeat(${Math.min(rows, tags.length)}, ${ROW}px)`,
                    gridAutoColumns: COLUMN,
                }}
            >
                {tags.map((listed) => (
                    <TagRow key={listed.key} listed={listed} />
                ))}
            </ul>
        </section>
    );
}
