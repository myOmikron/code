import { CheckIcon, XMarkIcon } from "@heroicons/react/20/solid";
import clsx from "clsx";
import { Button, Strong, Text } from "components";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import type { DeckTagResponse } from "src/api/generated";
import { DeckTagMarker } from "src/components/deck-tag-marker";
import type { TagFiltering } from "src/components/workspace/tags/use-tag-filter";
import { UNTAGGED } from "src/utils/deck-stats";
import { TAG_COLOR_FALLBACK, TAG_ICON_FALLBACK } from "src/utils/deck-tags";

/** Tags listed together */
export type TagGroup = {
    /** What they have in common, left out where there is only one kind */
    heading?: string;
    /** The tags */
    tags: Array<DeckTagResponse>;
};

/** The properties for {@link TagFilterList} */
export type TagFilterListProps = {
    /** The tags, apart by what they have in common; a group without any is left out */
    groups: Array<TagGroup>;
    /** The number of cards by tag, those without one under `UNTAGGED`; `undefined` while it is not known */
    counts: Record<string, number> | undefined;
    /** The filter the tags belong to */
    filtering: TagFiltering;
    /** What stands beside the hint, such as the way to the tag manager */
    children?: ReactNode;
};

/**
 * Every tag with its number of cards, and the cards without one. A click narrows the cards Tabs to
 * a tag, further clicks add others.
 *
 * @returns the list
 */
export function TagFilterList({ groups, counts, filtering, children }: TagFilterListProps) {
    const [t] = useTranslation("deck");
    const { chosen, toggle, clear } = filtering;
    const filled = groups.filter((group) => group.tags.length > 0);
    const row = (key: string, tag?: DeckTagResponse) => (
        <TagRow
            key={key}
            tag={tag}
            count={counts === undefined ? undefined : (counts[key] ?? 0)}
            chosen={chosen.includes(key)}
            onToggle={() => toggle(key)}
        />
    );
    return (
        <div className={"flex flex-col gap-4"}>
            <div className={"flex min-h-9 flex-wrap items-center justify-between gap-2"}>
                {chosen.length > 0 ? (
                    <Button plain onClick={clear}>
                        <XMarkIcon />
                        {t("button.clear-tag-filter")}
                    </Button>
                ) : (
                    <Text className={"min-w-0 flex-1 basis-40 text-xs/5!"}>
                        {filled.length === 0 ? t("label.no-tags") : t("description.tag-filter")}
                    </Text>
                )}
                {children}
            </div>
            {filled.map(({ heading, tags }) => (
                <section key={heading ?? ""} aria-label={heading} className={"flex flex-col gap-1"}>
                    {heading !== undefined && <Strong className={"text-xs"}>{heading}</Strong>}
                    <ul className={"-mx-2 flex flex-col gap-0.5"}>{tags.map((tag) => row(tag.uuid, tag))}</ul>
                </section>
            ))}
            <ul className={"-mx-2 border-t border-zinc-950/5 pt-2 dark:border-white/10"}>{row(UNTAGGED)}</ul>
        </div>
    );
}

/** The properties for {@link TagRow} */
type TagRowProps = {
    /** The tag, `undefined` for the cards without one */
    tag: DeckTagResponse | undefined;
    /** How many cards it is on, `undefined` while it is not known */
    count: number | undefined;
    /** Whether the cards Tabs show its cards */
    chosen: boolean;
    /** Chooses it, or gives it up again */
    onToggle: () => void;
};

/**
 * One tag to filter by
 *
 * @returns the row
 */
function TagRow({ tag, count, chosen, onToggle }: TagRowProps) {
    const [t] = useTranslation("deck");
    return (
        <li>
            <button
                type={"button"}
                aria-pressed={chosen}
                onClick={onToggle}
                className={clsx(
                    "flex w-full items-center gap-3 rounded-(--radius-control) px-2 py-1.5 text-left text-sm/6 transition pointer-coarse:py-2.5",
                    chosen
                        ? "bg-(--color-brand-500)/10 font-medium text-(--color-brand-700) dark:text-(--color-brand-300)"
                        : "text-zinc-950 hover:bg-zinc-950/5 dark:text-white dark:hover:bg-white/5",
                )}
            >
                <DeckTagMarker
                    color={tag?.color ?? TAG_COLOR_FALLBACK}
                    icon={tag?.icon ?? TAG_ICON_FALLBACK}
                    className={clsx(tag === undefined && "opacity-60")}
                />
                <span className={"min-w-0 flex-1 truncate"} title={tag?.name}>
                    {tag?.name ?? t("label.untagged")}
                </span>
                {chosen && <CheckIcon className={"size-4 shrink-0"} />}
                <span
                    className={clsx(
                        "shrink-0 text-xs font-normal tabular-nums",
                        !chosen && "text-zinc-500 dark:text-zinc-400",
                    )}
                >
                    {count !== undefined && t("label.cards-count", { count })}
                </span>
            </button>
        </li>
    );
}
