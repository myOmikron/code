import { Cog6ToothIcon } from "@heroicons/react/20/solid";
import { useTranslation } from "react-i18next";
import type { DeckTagResponse } from "src/api/generated";
import { DeckTagMarker } from "src/components/deck-tag-marker";

/** How many tags answer to a number key */
export const KEYED_TAGS = 9;

/** The properties for {@link DeckTagStrip} */
export type DeckTagStripProps = {
    /** The tags, in the order of their number keys */
    tags: Array<DeckTagResponse>;
    /** Opens the tag manager */
    onManage: () => void;
};

/**
 * The deck's tags and their number keys, at the lower end of a cards Tab
 *
 * @returns the strip, nothing without tags
 */
export function DeckTagStrip({ tags, onManage }: DeckTagStripProps) {
    const [t] = useTranslation("deck");
    const [tg] = useTranslation();
    if (tags.length === 0) return null;
    const key = "font-sans text-xs font-normal text-zinc-400 dark:text-zinc-500";
    return (
        <aside
            aria-label={t("label.tags")}
            className={
                "flex shrink-0 items-center gap-1.5 border-t border-zinc-950/10 bg-zinc-100 px-2 py-1 dark:border-white/10 dark:bg-zinc-900"
            }
        >
            <button
                type={"button"}
                onClick={onManage}
                aria-label={tg("button.manage-tags")}
                title={tg("button.manage-tags")}
                className={
                    "flex shrink-0 items-center gap-1.5 rounded-(--radius-control) p-1.5 text-zinc-500 transition hover:bg-lime-400/15 hover:text-lime-700 dark:text-zinc-400 dark:hover:text-lime-300"
                }
            >
                <Cog6ToothIcon className={"size-4"} />
                <kbd className={key}>{"T"}</kbd>
            </button>
            <ul className={"flex min-w-0 items-center gap-1.5 overflow-x-auto overscroll-x-contain"}>
                {tags.map((tag, index) => (
                    <li
                        key={tag.uuid}
                        className={
                            "flex shrink-0 items-center gap-1.5 rounded-(--radius-control) px-1.5 py-1 text-xs font-medium text-zinc-700 dark:text-zinc-200"
                        }
                    >
                        <DeckTagMarker color={tag.color} icon={tag.icon} size={"sm"} />
                        <span>{tag.name}</span>
                        {index < KEYED_TAGS && <kbd className={key}>{index + 1}</kbd>}
                    </li>
                ))}
            </ul>
        </aside>
    );
}
