import clsx from "clsx";
import type { DeckOverviewResponse, FormatRulesResponse } from "src/api/generated";
import type { MenuAt } from "src/components/context-menu";
import { useDeckLabels } from "src/components/deck-labels";
import { DeckTile } from "src/components/deck-tile";
import type { FiledDrag } from "src/utils/folder-drag";

/**
 * The properties for {@link DeckFormatGroups}
 */
export type DeckFormatGroupsProps = {
    /** The decks to show */
    decks: Array<DeckOverviewResponse>;
    /** The formats the service offers */
    formats: Array<FormatRulesResponse>;
    /** Whether the decks were put away and step back */
    faded: boolean;
    /** The deck keyboard navigation points at, `null` for none */
    selected: string | null;
    /** Records pointer or focus arriving on a deck */
    onSelect: (uuid: string) => void;
    /** Opens the page's menu on a deck, at a point */
    onMenu: (deck: DeckOverviewResponse, at: MenuAt) => void;
    /** Dragging decks into folders */
    drag: FiledDrag<"deck">;
};

/**
 * Decks lying in one place, under the formats they are built for.
 *
 * @returns one grid per format
 */
export function DeckFormatGroups({ decks, formats, faded, selected, onSelect, onMenu, drag }: DeckFormatGroupsProps) {
    const labels = useDeckLabels();

    return byFormat(decks, formats).map((group) => (
        <div key={group.format} className={"flex flex-col gap-3"}>
            <div className={"flex items-center gap-2 pl-1"}>
                <h3 className={"text-xs font-semibold tracking-wide text-zinc-500 uppercase dark:text-zinc-400"}>
                    {labels.format(group.format)}
                </h3>
                <span className={"text-xs text-zinc-500 tabular-nums dark:text-zinc-400"}>{group.decks.length}</span>
            </div>

            <ul className={clsx("grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4", faded && "opacity-75")}>
                {group.decks.map((overview) => (
                    <DeckTile
                        key={overview.deck.uuid}
                        overview={overview}
                        rules={formats.find((rules) => rules.slug === overview.deck.format)}
                        onMenu={onMenu}
                        selected={selected === overview.deck.uuid}
                        onActivate={() => onSelect(overview.deck.uuid)}
                        drag={drag.source(
                            { kind: "deck", uuid: overview.deck.uuid, from: overview.deck.folder ?? null },
                            overview.deck.name,
                        )}
                        dragged={drag.isDragged(overview.deck.uuid)}
                    />
                ))}
            </ul>
        </div>
    ));
}

/**
 * The decks sorted into the formats they are built for
 *
 * The formats keep the order the service offers them in, which puts Commander
 * first; a deck built for a format the service no longer knows lands at the end
 * under its own slug rather than disappearing.
 *
 * @param decks the decks to sort
 * @param formats the formats the service offers
 *
 * @returns one group per format that holds decks
 */
function byFormat(
    decks: Array<DeckOverviewResponse>,
    formats: Array<FormatRulesResponse>,
): Array<{ format: string; decks: Array<DeckOverviewResponse> }> {
    const groups = new Map<string, Array<DeckOverviewResponse>>();
    for (const overview of decks) {
        const group = groups.get(overview.deck.format);
        if (group === undefined) groups.set(overview.deck.format, [overview]);
        else group.push(overview);
    }

    const order = formats.map((rules) => rules.slug);
    return Array.from(groups, ([format, inGroup]) => ({ format, decks: inGroup })).sort((left, right) => {
        const ranked = rank(order, left.format) - rank(order, right.format);
        return ranked === 0 ? left.format.localeCompare(right.format) : ranked;
    });
}

/**
 * Where a format sits in the offered order
 *
 * @param order the offered formats
 * @param format the format
 *
 * @returns its position, anything unknown at the end
 */
function rank(order: Array<string>, format: string): number {
    const index = order.indexOf(format);
    return index === -1 ? order.length : index;
}
