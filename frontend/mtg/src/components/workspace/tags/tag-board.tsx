import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import type { DeckTagResponse } from "src/api/generated";
import { useTabShape } from "src/components/workspace/tab-shaped";
import { TagColumns } from "src/components/workspace/tags/tag-columns";
import { TagList } from "src/components/workspace/tags/tag-list";
import { TagStrip } from "src/components/workspace/tags/tag-strip";
import type { TagFiltering } from "src/components/workspace/tags/use-tag-filter";
import { UNTAGGED } from "src/utils/deck-stats";
import type { DropPlace, TagColumn } from "src/workspace/card-drop";
import type { SubjectRef } from "src/workspace/subjects";

/** Tags listed together */
export type TagGroup = {
    /** What they have in common, left out where there is only one kind */
    heading?: string;
    /** The tags */
    tags: Array<DeckTagResponse>;
};

/** A tag as every shape of the Tab lists it, or the cards without one */
export type ListedTag = {
    /** Its uuid, `UNTAGGED` for the cards without one */
    key: string;
    /** The tag, `undefined` for the cards without one */
    tag: DeckTagResponse | undefined;
    /** How many cards it is on, `undefined` while it is not known */
    count: number | undefined;
    /** Whether the cards Tabs show its cards */
    chosen: boolean;
    /** Chooses it, or gives it up again */
    toggle: () => void;
    /** Where a card dropped on it goes */
    place: DropPlace;
};

/** Tags listed together, as every shape of the Tab lists them */
export type ListedGroup = {
    /** What they have in common, `undefined` where there is only one kind */
    heading: string | undefined;
    /** The tags */
    tags: Array<ListedTag>;
};

/** What every shape of the Tab shows */
export type TagLayoutProps = {
    /** The tags, apart by what they have in common, none of them empty */
    groups: Array<ListedGroup>;
    /** Whether any of the groups has a heading, which the others then leave room for */
    headed: boolean;
    /** The cards without a tag */
    untagged: ListedTag;
    /** Whether the cards Tabs are narrowed to a tag */
    filtered: boolean;
    /** Shows every card again */
    onClear: () => void;
    /** The way to the tag manager, for whoever may change tags */
    manage: ReactNode;
};

/** The cards of one column */
export type TagColumnCards = {
    /** The uuid of the tag, `UNTAGGED` for the cards without one */
    tag: string;
    /** What a card dragged out of the column says about it, `undefined` for the cards without a tag */
    column: TagColumn | undefined;
};

/** The properties for {@link TagBoard} */
export type TagBoardProps = {
    /** The deck or collection */
    subject: SubjectRef;
    /** The tags, apart by what they have in common; a group without any is left out */
    groups: Array<TagGroup>;
    /** The number of cards by tag, those without one under `UNTAGGED`; `undefined` while it is not known */
    counts: Record<string, number> | undefined;
    /** The filter the tags belong to */
    filtering: TagFiltering;
    /** Whether the reader may assign a tag */
    writable: (tag: DeckTagResponse) => boolean;
    /** Whether the reader may assign any */
    editable: boolean;
    /** The cards of a column, for a Tab with room for them */
    cardsOf: (column: TagColumnCards) => ReactNode;
    /** The way to the tag manager, for whoever may change tags */
    manage: ReactNode;
};

/**
 * Every tag with its number of cards, and the cards without one, in the shape of the Tab: a list,
 * side by side, or as columns with their cards. A click narrows the cards Tabs to a tag, further
 * clicks add others. A card dropped on a tag gets it, and leaves the one whose column it comes from.
 * The Tab has to be a `TabShaped`.
 *
 * @returns the tags
 */
export function TagBoard({ subject, groups, counts, filtering, writable, editable, cardsOf, manage }: TagBoardProps) {
    const [tg] = useTranslation();
    const shape = useTabShape();
    const { chosen, toggle, clear } = filtering;
    const listed = (key: string, tag?: DeckTagResponse): ListedTag => ({
        key,
        tag,
        count: counts === undefined ? undefined : (counts[key] ?? 0),
        chosen: chosen.includes(key),
        toggle: () => toggle(key),
        place: {
            to: "tag",
            subject,
            tag: key,
            name: tag?.name ?? tg("label.untagged"),
            writable: tag === undefined ? editable : writable(tag),
        },
    });
    const filled = groups.filter(({ tags }) => tags.length > 0);
    const layout: TagLayoutProps = {
        groups: filled.map(({ heading, tags }) => ({ heading, tags: tags.map((tag) => listed(tag.uuid, tag)) })),
        headed: filled.some(({ heading }) => heading !== undefined),
        untagged: listed(UNTAGGED),
        filtered: chosen.length > 0,
        onClear: clear,
        manage,
    };
    if (shape === "flat") return <TagStrip {...layout} />;
    if (shape === "narrow") return <TagList {...layout} />;
    return (
        <TagColumns
            {...layout}
            cardsOf={({ key, tag }) =>
                cardsOf({
                    tag: key,
                    column: tag && { tag: tag.uuid, name: tag.name, writable: writable(tag) },
                })
            }
        />
    );
}
