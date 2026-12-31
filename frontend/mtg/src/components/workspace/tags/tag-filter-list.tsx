import { CheckIcon, LockClosedIcon, XMarkIcon } from "@heroicons/react/20/solid";
import clsx from "clsx";
import { Button, Strong, Text } from "components";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import type { DeckTagResponse } from "src/api/generated";
import { DeckTagMarker } from "src/components/deck-tag-marker";
import type { TagFiltering } from "src/components/workspace/tags/use-tag-filter";
import { useCardTarget, useHeldCard } from "src/components/workspace/use-card-drop";
import { useKeepTab } from "src/context/workspace-context";
import { UNTAGGED } from "src/utils/deck-stats";
import { TAG_COLOR_FALLBACK, TAG_ICON_FALLBACK } from "src/utils/deck-tags";
import { effectOf } from "src/workspace/card-drop";
import type { DropPlace } from "src/workspace/card-drop";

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
    /** A tag as a place to drop a card at */
    placeOf: (tag: DeckTagResponse) => DropPlace;
    /** What stands beside the hint, such as the way to the tag manager */
    children?: ReactNode;
};

/**
 * Every tag with its number of cards, and the cards without one. A click narrows the cards Tabs to
 * a tag, further clicks add others. A card dropped on a tag gets it.
 *
 * @returns the list
 */
export function TagFilterList({ groups, counts, filtering, placeOf, children }: TagFilterListProps) {
    const [t] = useTranslation("deck");
    const { chosen, toggle, clear } = filtering;
    const filled = groups.filter((group) => group.tags.length > 0);
    const row = (key: string, tag?: DeckTagResponse) => (
        <TagRow
            key={key}
            tag={tag}
            count={counts === undefined ? undefined : (counts[key] ?? 0)}
            chosen={chosen.includes(key)}
            place={tag === undefined ? null : placeOf(tag)}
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
    /** Where a card dropped on it goes, `null` where it takes none */
    place: DropPlace | null;
    /** Chooses it, or gives it up again */
    onToggle: () => void;
};

/**
 * One tag to filter by and to drop cards on
 *
 * @returns the row
 */
function TagRow({ tag, count, chosen, place, onToggle }: TagRowProps) {
    const [t] = useTranslation("deck");
    const held = useHeldCard();
    const { over, handlers } = useCardTarget(() => place, useKeepTab());
    const locked = held !== null && place?.to === "tag" && !place.writable;
    const refuses = held !== null && (place === null || effectOf(held, place) === null);
    return (
        <li>
            <button
                {...handlers}
                type={"button"}
                data-drop-refused={refuses ? true : undefined}
                aria-pressed={chosen}
                onClick={onToggle}
                className={clsx(
                    "flex w-full items-center gap-3 rounded-(--radius-control) px-2 py-1.5 text-left text-sm/6 transition pointer-coarse:py-2.5",
                    over !== null
                        ? "bg-lime-400 text-zinc-950"
                        : chosen
                          ? "bg-(--color-brand-500)/10 text-(--color-brand-700) dark:text-(--color-brand-300)"
                          : "text-zinc-950 hover:bg-zinc-950/5 dark:text-white dark:hover:bg-white/5",
                    chosen && "font-medium",
                    refuses && "opacity-40",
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
                {locked && <LockClosedIcon className={"size-3.5 shrink-0"} />}
                <span
                    className={clsx(
                        "shrink-0 text-xs font-normal tabular-nums",
                        over !== null ? "text-zinc-800" : !chosen && "text-zinc-500 dark:text-zinc-400",
                    )}
                >
                    {count !== undefined && t("label.cards-count", { count })}
                </span>
            </button>
        </li>
    );
}
