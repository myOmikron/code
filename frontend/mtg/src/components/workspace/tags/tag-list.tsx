import { Strong } from "components";
import { TabScroll } from "src/components/workspace/tab-scroll";
import { TabSubjectLine } from "src/components/workspace/tab-subject-line";
import type { TagLayoutProps } from "src/components/workspace/tags/tag-board";
import { TagFilterBar } from "src/components/workspace/tags/tag-filter-bar";
import { TagRow } from "src/components/workspace/tags/tag-row";

/**
 * The tags below each other, for a narrow Tab
 *
 * @returns the list
 */
export function TagList(layout: TagLayoutProps) {
    const { groups, untagged } = layout;
    return (
        <div className={"flex h-full flex-col"}>
            <TabSubjectLine />
            <TabScroll className={"flex-1"}>
                <div className={"flex flex-col gap-4 p-4"}>
                    <TagFilterBar {...layout} />
                    {groups.map(({ heading, tags }) => (
                        <section key={heading ?? ""} aria-label={heading} className={"flex flex-col gap-1"}>
                            {heading !== undefined && <Strong className={"text-xs"}>{heading}</Strong>}
                            <ul className={"-mx-2 flex flex-col gap-0.5"}>
                                {tags.map((listed) => (
                                    <TagRow key={listed.key} listed={listed} />
                                ))}
                            </ul>
                        </section>
                    ))}
                    <ul className={"-mx-2 border-t border-zinc-950/5 pt-2 dark:border-white/10"}>
                        <TagRow listed={untagged} />
                    </ul>
                </div>
            </TabScroll>
        </div>
    );
}
