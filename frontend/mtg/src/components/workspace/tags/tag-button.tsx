import { CheckIcon, LockClosedIcon } from "@heroicons/react/20/solid";
import clsx from "clsx";
import { useTranslation } from "react-i18next";
import { DeckTagMarker } from "src/components/deck-tag-marker";
import type { ListedTag } from "src/components/workspace/tags/tag-board";
import type { TagTarget } from "src/components/workspace/tags/use-tag-target";
import { TAG_COLOR_FALLBACK, TAG_ICON_FALLBACK } from "src/utils/deck-tags";

/** The properties for {@link TagButton} */
export type TagButtonProps = {
    /** The tag */
    listed: ListedTag;
    /** What it shows while a card is dragged */
    target: Omit<TagTarget, "handlers">;
};

/**
 * A tag with its number of cards, which narrows the cards Tabs to it
 *
 * @returns the button, as wide as the room it has
 */
export function TagButton({ listed, target }: TagButtonProps) {
    const [tg] = useTranslation();
    const { tag, count, chosen, toggle } = listed;
    const { over, refuses, locked } = target;
    return (
        <button
            type={"button"}
            data-drop-refused={refuses ? true : undefined}
            aria-pressed={chosen}
            onClick={toggle}
            className={clsx(
                "flex w-full min-w-0 items-center gap-3 rounded-(--radius-control) px-2 py-1.5 text-left text-sm/6 transition pointer-coarse:py-2.5",
                over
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
                {tag?.name ?? tg("label.untagged")}
            </span>
            {chosen && <CheckIcon className={"size-4 shrink-0"} />}
            {locked && <LockClosedIcon className={"size-3.5 shrink-0"} />}
            <span
                className={clsx(
                    "shrink-0 text-xs font-normal tabular-nums",
                    over ? "text-zinc-800" : !chosen && "text-zinc-500 dark:text-zinc-400",
                )}
            >
                {count !== undefined && tg("label.cards", { count, amount: count })}
            </span>
        </button>
    );
}
