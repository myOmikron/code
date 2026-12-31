import {
    AdjustmentsHorizontalIcon,
    ArchiveBoxIcon,
    CheckIcon,
    FunnelIcon,
    ListBulletIcon,
    RectangleStackIcon,
    Squares2X2Icon,
    TableCellsIcon,
} from "@heroicons/react/20/solid";
import clsx from "clsx";
import { Dropdown, DropdownButton, DropdownDivider, DropdownItem, DropdownLabel, DropdownMenu } from "components";
import type { ComponentType } from "react";
import { useTranslation } from "react-i18next";
import type { DeckZone } from "src/api/generated";
import { useDeckLabels } from "src/components/deck-labels";
import { DECK_GROUPINGS, DECK_SORTS } from "src/utils/deck-grouping";
import type { DeckGrouping, DeckSort } from "src/utils/deck-grouping";
import { DECK_TILE_SIZES, DECK_VIEWS } from "src/utils/deck-view-settings";
import type { DeckTileSize, DeckView } from "src/utils/deck-view-settings";
import { withZone } from "src/workspace/deck/deck-tab-view";

/** The mark of each layout */
const VIEW_ICONS: Record<DeckView, ComponentType<{ className?: string }>> = {
    grid: Squares2X2Icon,
    stack: RectangleStackIcon,
    list: ListBulletIcon,
    table: TableCellsIcon,
};

/** How the cards of one Tab are laid out */
export type Arrange = {
    /** The layout */
    view: DeckView;
    /** What the cards are grouped by */
    grouping: DeckGrouping;
    /** What the cards of a group are ordered by */
    sort: DeckSort;
    /** How big the cards are drawn */
    size: DeckTileSize;
    /** The zones that show, `undefined` for all */
    zones: Array<DeckZone> | undefined;
};

/** The properties for {@link CardSize} */
export type CardSizeProps = {
    /** How big the cards are drawn */
    size: DeckTileSize;
    /** Changes it */
    onChange: (size: DeckTileSize) => void;
    /** Additional CSS classes */
    className?: string;
};

/**
 * Sets how big the cards are drawn
 *
 * @returns the slider
 */
export function CardSize({ size, onChange, className }: CardSizeProps) {
    const [t] = useTranslation("deck");
    return (
        <input
            type={"range"}
            min={0}
            max={DECK_TILE_SIZES.length - 1}
            step={1}
            value={DECK_TILE_SIZES.indexOf(size)}
            aria-label={t("label.card-size")}
            title={t("label.card-size")}
            onChange={(event) => onChange(DECK_TILE_SIZES[Number(event.target.value)] ?? "m")}
            className={clsx("h-1 cursor-pointer accent-(--color-accent)", className)}
        />
    );
}

/** The properties for {@link DeckArrange} */
export type DeckArrangeProps = {
    /** The layout as it is */
    arrange: Arrange;
    /** Changes parts of it */
    onChange: (next: Partial<Arrange>) => void;
    /** The zones the format has */
    zones: Array<DeckZone>;
    /** Whether the cards carry the marks of the Physical deck */
    physical: boolean;
    /** Turns those marks on or off, left out for a reader who may not see the Physical deck */
    onChangePhysical?: (on: boolean) => void;
};

/**
 * How a cards Tab is laid out: the view, the size, the zones that show, grouping and order
 *
 * @returns the controls, sized by the Tab
 */
export function DeckArrange({ arrange, onChange, zones, physical, onChangePhysical }: DeckArrangeProps) {
    const [t] = useTranslation("deck");
    const labels = useDeckLabels();
    const { view, grouping, sort, size } = arrange;
    const segment = (on: boolean) =>
        clsx(
            "flex items-center gap-1 rounded-[calc(var(--radius-control)-0.125rem)] p-1.5 text-xs transition",
            on
                ? "bg-(--surface-card) text-zinc-950 shadow-(--shadow-card-sm) dark:text-white"
                : "text-zinc-500 hover:text-lime-700 dark:text-zinc-400 dark:hover:text-lime-300",
        );
    const mark = (on: boolean) => (on ? <CheckIcon /> : <span className={"size-4"} />);

    return (
        <span className={"flex min-w-0 flex-wrap items-center gap-1.5 @sm:gap-2"}>
            <span
                className={
                    "flex items-center rounded-(--radius-control) bg-zinc-950/5 p-0.5 ring-1 ring-zinc-950/5 dark:bg-white/10 dark:ring-white/10"
                }
            >
                {DECK_VIEWS.map((option) => {
                    const Icon = VIEW_ICONS[option];
                    return (
                        <button
                            key={option}
                            type={"button"}
                            aria-pressed={view === option}
                            aria-label={t(`label.view-${option}`)}
                            title={t(`label.view-${option}`)}
                            onClick={() => onChange({ view: option })}
                            className={segment(view === option)}
                        >
                            <Icon className={"size-4"} />
                        </button>
                    );
                })}
                {onChangePhysical !== undefined && (
                    <>
                        <span className={"mx-0.5 h-4 w-px bg-zinc-950/10 dark:bg-white/15"} />
                        <button
                            type={"button"}
                            aria-pressed={physical}
                            aria-label={t("accessibility.physical-marks")}
                            title={t("accessibility.physical-marks")}
                            onClick={() => onChangePhysical(!physical)}
                            className={segment(physical)}
                        >
                            <ArchiveBoxIcon className={"size-4"} />
                            <span className={"sr-only @3xl:not-sr-only"}>{t("label.physical")}</span>
                        </button>
                    </>
                )}
            </span>

            {(view === "grid" || view === "stack") && (
                <CardSize size={size} onChange={(next) => onChange({ size: next })} className={"w-20 @max-lg:hidden"} />
            )}

            <Dropdown>
                <DropdownButton outline={true} aria-label={t("accessibility.shown-zones")}>
                    <FunnelIcon className={clsx(arrange.zones !== undefined && "fill-(--color-accent)!")} />
                    <span className={"max-w-32 truncate @max-2xl:sr-only"}>
                        {arrange.zones === undefined
                            ? t("label.all-zones")
                            : arrange.zones.map((zone) => labels.zone(zone)).join(", ")}
                    </span>
                </DropdownButton>
                <DropdownMenu anchor={"bottom end"}>
                    <DropdownItem onClick={() => onChange({ zones: undefined })}>
                        {mark(arrange.zones === undefined)}
                        <DropdownLabel>{t("label.all-zones")}</DropdownLabel>
                    </DropdownItem>
                    <DropdownDivider />
                    {zones.map((zone) => (
                        <DropdownItem
                            key={zone}
                            onClick={() => onChange({ zones: withZone(arrange.zones, zone, zones) })}
                        >
                            {mark(arrange.zones?.includes(zone) ?? true)}
                            <DropdownLabel>{labels.zone(zone)}</DropdownLabel>
                        </DropdownItem>
                    ))}
                </DropdownMenu>
            </Dropdown>

            <Dropdown>
                <DropdownButton outline={true} aria-label={t("label.arrange")}>
                    <AdjustmentsHorizontalIcon />
                    <span className={"@max-2xl:sr-only"}>{labels.grouping(grouping)}</span>
                </DropdownButton>
                <DropdownMenu anchor={"bottom end"}>
                    {DECK_GROUPINGS.map((option) => (
                        <DropdownItem key={option} onClick={() => onChange({ grouping: option })}>
                            {mark(grouping === option)}
                            <DropdownLabel>{labels.grouping(option)}</DropdownLabel>
                        </DropdownItem>
                    ))}
                    <DropdownDivider />
                    {DECK_SORTS.map((option) => (
                        <DropdownItem key={option} onClick={() => onChange({ sort: option })}>
                            {mark(sort === option)}
                            <DropdownLabel>{labels.sort(option)}</DropdownLabel>
                        </DropdownItem>
                    ))}
                </DropdownMenu>
            </Dropdown>
        </span>
    );
}
