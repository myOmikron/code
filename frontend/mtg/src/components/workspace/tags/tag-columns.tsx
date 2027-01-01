import clsx from "clsx";
import { Strong } from "components";
import type { ReactNode } from "react";
import { TabScroll } from "src/components/workspace/tab-scroll";
import { TabSubjectLine } from "src/components/workspace/tab-subject-line";
import type { ListedTag, TagLayoutProps } from "src/components/workspace/tags/tag-board";
import { TagButton } from "src/components/workspace/tags/tag-button";
import { TagFilterBar } from "src/components/workspace/tags/tag-filter-bar";
import { useTagTarget } from "src/components/workspace/tags/use-tag-target";

/** The properties for {@link TagColumns} */
export type TagColumnsProps = TagLayoutProps & {
    /** The cards of a tag, which fill the height they are given */
    cardsOf: (listed: ListedTag) => ReactNode;
};

/**
 * A column per tag with its cards, for a large Tab. The cards without a tag come first and stay in
 * sight, since they are what is sorted into the others.
 *
 * @returns the columns, which scroll sideways
 */
export function TagColumns({ cardsOf, ...layout }: TagColumnsProps) {
    const { groups, untagged } = layout;
    const headed = groups.some(({ heading }) => heading !== undefined);
    return (
        <div className={"flex h-full flex-col"}>
            <TabSubjectLine />
            <div className={"shrink-0 px-4 pt-3"}>
                <TagFilterBar {...layout} />
            </div>
            <TabScroll name={"large"} sideways={true} className={"flex-1"}>
                <div className={"flex h-full gap-4 py-3 pr-4"}>
                    <div
                        className={clsx(
                            "z-10 flex h-full flex-col bg-(--surface-card) pl-4 @4xl:sticky @4xl:left-0",
                            headed && "pt-6",
                        )}
                    >
                        <Column listed={untagged} cardsOf={cardsOf} />
                    </div>
                    {groups.map(({ heading, tags }) => (
                        <section key={heading ?? ""} aria-label={heading} className={"flex h-full flex-col"}>
                            {heading !== undefined && <Strong className={"h-6 shrink-0 text-xs"}>{heading}</Strong>}
                            <div className={"flex min-h-0 flex-1 gap-3"}>
                                {tags.map((listed) => (
                                    <Column key={listed.key} listed={listed} cardsOf={cardsOf} />
                                ))}
                            </div>
                        </section>
                    ))}
                </div>
            </TabScroll>
        </div>
    );
}

/** The properties for {@link Column} */
type ColumnProps = Pick<TagColumnsProps, "cardsOf"> & {
    /** The tag */
    listed: ListedTag;
};

/**
 * One tag to filter by, with its cards. All of it takes a card that is dropped.
 *
 * @returns the column
 */
function Column({ listed, cardsOf }: ColumnProps) {
    const { handlers, over, refuses, locked } = useTagTarget(listed.place);
    return (
        <section
            {...handlers}
            aria-label={listed.place.name}
            data-tag-column={listed.key}
            className={clsx(
                "@container flex min-h-0 w-60 flex-1 flex-col rounded-lg p-1 ring-1 transition ring-inset",
                over
                    ? "bg-lime-400/25 ring-2 ring-lime-500"
                    : "bg-zinc-950/2.5 ring-zinc-950/5 dark:bg-white/2.5 dark:ring-white/10",
                refuses && "opacity-50",
            )}
        >
            <TagButton listed={listed} target={{ over: false, refuses: false, locked }} />
            {cardsOf(listed)}
        </section>
    );
}
