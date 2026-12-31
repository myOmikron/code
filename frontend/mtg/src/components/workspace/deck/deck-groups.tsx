import clsx from "clsx";
import { StackedList } from "components";
import { useLayoutEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import type { DeckTagResponse, DeckZone } from "src/api/generated";
import { bigger, GroupHeading, MAYBE_SECTION, Tile } from "src/components/deck-card-grid";
import { distribute, Stack } from "src/components/deck-card-stacks";
import type { StackContext } from "src/components/deck-card-stacks";
import { useDeckLabels } from "src/components/deck-labels";
import { ManaCost } from "src/components/mana-cost";
import { DeckEntryRow } from "src/components/workspace/deck/deck-entry-row";
import { DeckEntryTable } from "src/components/workspace/deck/deck-entry-table";
import { isMaybeGroup } from "src/utils/deck-grouping";
import type { DeckGroup, DeckGrouping } from "src/utils/deck-grouping";
import type { DeckTileSize, DeckView } from "src/utils/deck-view-settings";
import type { CollapsedGroups } from "src/utils/use-collapsed-groups";
import { useMediaQuery } from "src/utils/use-media-query";
import { CARD_WIDTHS, keepsPairs, stackColumns } from "src/workspace/deck/deck-tab-view";

/** From which width on the commander is drawn bigger than the rest, in pixels */
const ROOMY = 480;

/** What every layout is handed about the deck around a card, and what a card can be told */
export type CardContext = Omit<StackContext, "width" | "touch">;

/** The properties for {@link DeckGroups} */
export type DeckGroupsProps = {
    /** The cards, grouped and ordered */
    groups: Array<DeckGroup>;
    /** What they are grouped by */
    grouping: DeckGrouping;
    /** The layout */
    view: DeckView;
    /** How big the cards are drawn */
    size: DeckTileSize;
    /** Which groups are folded away */
    collapsed: CollapsedGroups;
    /** The deck around the cards */
    context: CardContext;
};

/**
 * Names groups the way the grouping spells their keys
 *
 * @param grouping what the cards are grouped by
 * @param tags the tags that exist
 *
 * @returns the name of a group by its key
 */
function useGroupNames(grouping: DeckGrouping, tags: Array<DeckTagResponse>): (key: string) => ReactNode {
    const [t] = useTranslation("deck");
    const labels = useDeckLabels();
    return (key) => {
        if (key.startsWith("zone:")) return labels.zone(key.slice("zone:".length) as DeckZone);
        switch (grouping) {
            case "zone":
                return labels.zone(key as DeckZone);
            case "mana":
                return key === "7" ? t("label.mana-value-cap", { value: key }) : t("label.mana-value", { value: key });
            case "color":
                if (key === "multicolor") return t("label.color-multicolor");
                return <ManaCost value={key === "colorless" ? "{C}" : `{${key}}`} />;
            case "tag":
                return tags.find((tag) => tag.uuid === key)?.name ?? t("label.untagged");
            case "type":
                return labels.type(key);
        }
    };
}

/** The properties for {@link CardGrid} */
type CardGridProps = {
    /** The group */
    group: DeckGroup;
    /** How big the cards are drawn */
    size: DeckTileSize;
    /** The deck around the cards */
    context: CardContext;
};

/**
 * One group as pictures, as many side by side as the Tab has room for
 *
 * @returns the grid
 */
function CardGrid({ group, size, context }: CardGridProps) {
    const { violations, tags, isFlipped, onFlip, ...handlers } = context;
    const width = CARD_WIDTHS[size];
    const least = keepsPairs(size) ? `min(${width}px, calc(50% - 0.5rem))` : `min(${width}px, 100%)`;
    return (
        <ul
            className={"grid gap-2 @xl:gap-3"}
            style={{ gridTemplateColumns: `repeat(auto-fill, minmax(${least}, 1fr))` }}
        >
            {group.cards.map((card) => (
                <Tile
                    key={card.uuid}
                    card={card}
                    remarks={violations.get(card.uuid) ?? []}
                    tags={tags}
                    strip={handlers.onToggleTag !== undefined || tags.length > 0}
                    width={`${width}px`}
                    flipped={isFlipped(card)}
                    onFlip={() => onFlip(card)}
                    {...handlers}
                />
            ))}
        </ul>
    );
}

/**
 * The cards of a Tab under their headings, in one of the four layouts
 *
 * @returns the groups
 */
export function DeckGroups({ groups, grouping, view, size, collapsed, context }: DeckGroupsProps) {
    const name = useGroupNames(grouping, context.tags);
    const touch = useMediaQuery("(pointer: coarse)");
    const area = useRef<HTMLDivElement>(null);
    const [width, setWidth] = useState(0);

    useLayoutEffect(() => {
        const element = area.current;
        if (element === null) return;
        const measure = () => {
            if (element.clientWidth > 0) setWidth(element.clientWidth);
        };
        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(element);
        return () => observer.disconnect();
    }, []);

    const heading = (group: DeckGroup) => (
        <GroupHeading
            commander={group.key === "zone:Commander"}
            maybe={isMaybeGroup(group.key)}
            copies={group.copies}
            withMdfcs={group.withMdfcs}
            collapsed={collapsed.isCollapsed(group.key)}
            onToggle={() => collapsed.toggle(group.key)}
        >
            {name(group.key)}
        </GroupHeading>
    );

    if (view === "stack") {
        const across = stackColumns(width, size);
        return (
            <div ref={area} className={"flex items-start gap-x-3"}>
                {distribute(groups, across).map((column, index) => (
                    <div key={index} className={"flex min-w-0 flex-1 flex-col gap-6"}>
                        {column.map((group) => (
                            <div
                                key={group.key}
                                data-group={group.key}
                                className={clsx(
                                    "@container flex min-w-0 flex-col gap-3",
                                    isMaybeGroup(group.key) && "opacity-75",
                                )}
                            >
                                <div
                                    className={
                                        "-ml-1 overflow-hidden pl-1 [&_button]:min-w-0 [&_strong]:overflow-hidden [&_strong]:whitespace-nowrap @max-[13rem]:[&_strong]:text-sm/5 [&_svg]:shrink-0 [&>div]:gap-1.5 @max-[13rem]:[&>div>span+span]:hidden"
                                    }
                                >
                                    {heading(group)}
                                </div>
                                {!collapsed.isCollapsed(group.key) && (
                                    <Stack
                                        group={group}
                                        width={`${Math.round(width / across)}px`}
                                        touch={touch}
                                        {...context}
                                    />
                                )}
                            </div>
                        ))}
                    </div>
                ))}
            </div>
        );
    }

    return (
        <div ref={area} className={"flex flex-col gap-6"}>
            {groups.map((group) => (
                <section
                    key={group.key}
                    data-group={group.key}
                    className={clsx("flex min-w-0 flex-col gap-2", isMaybeGroup(group.key) && MAYBE_SECTION)}
                >
                    {heading(group)}
                    {collapsed.isCollapsed(group.key) ? null : view === "grid" ? (
                        <CardGrid
                            group={group}
                            size={group.key === "zone:Commander" && width >= ROOMY ? bigger(size) : size}
                            context={context}
                        />
                    ) : view === "list" ? (
                        <StackedList>
                            {group.cards.map((card) => (
                                <DeckEntryRow key={card.uuid} card={card} context={context} />
                            ))}
                        </StackedList>
                    ) : (
                        <DeckEntryTable cards={group.cards} context={context} />
                    )}
                </section>
            ))}
        </div>
    );
}
