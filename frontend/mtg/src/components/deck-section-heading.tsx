/**
 * The properties for {@link DeckSectionHeading}
 */
export type DeckSectionHeadingProps = {
    /** What the section holds */
    title: string;
    /** How many decks are in it */
    count: number;
};

/**
 * The line above a section of the deck list.
 *
 * @returns the heading, its count and a rule filling the rest of the line
 */
export function DeckSectionHeading({ title, count }: DeckSectionHeadingProps) {
    return (
        <div className={"flex items-center gap-3"}>
            <h2 className={"truncate text-base/7 font-semibold text-zinc-950 dark:text-white"}>{title}</h2>
            <span
                className={
                    "rounded-(--radius-pill) bg-zinc-950/5 px-2 py-0.5 text-xs font-medium text-zinc-600 tabular-nums dark:bg-white/10 dark:text-zinc-300"
                }
            >
                {count}
            </span>
            <span className={"h-px flex-1 bg-zinc-950/5 dark:bg-white/10"} />
        </div>
    );
}
