import React from "react";
import clsx from "clsx";
import * as Headless from "@headlessui/react";
import { CUT, CUT_INNER, LABEL } from "./shape.ts";

/**
 * The frame of a filter tile, on the Headless `Radio` or `Checkbox` itself, lit by its `data-checked`
 */
const FRAME = clsx(
    CUT.md,
    "group bg-atl-edge flex h-full w-full cursor-pointer p-px text-left outline-none",
    "data-hover:bg-atl-frame data-checked:bg-atl-frame data-focus:bg-atl-cyan",
    "data-disabled:cursor-default data-disabled:opacity-40",
);

/**
 * The properties of the content every filter tile shares
 */
type TileContentProps = {
    /** An icon drawn in the current text colour, 20px in a 36px cell */
    icon?: React.ReactNode;
    /** What the filter selects */
    label: React.ReactNode;
    /** How many items match it */
    count: React.ReactNode;
    /** Set the count in red, for a filter of what is due or broken */
    alert?: boolean;
};

/**
 * The inside of a filter tile: icon cell, label, the count large in Michroma; checked it fills teal
 */
function TileContent(props: TileContentProps) {
    return (
        <span
            className={clsx(
                CUT_INNER.md,
                "bg-atl-tile flex min-h-16 min-w-0 grow items-center gap-3 px-3 py-2.5 transition-colors duration-150",
                "group-data-active:bg-atl-wash-high",
                "group-data-checked:bg-atl-frame group-data-checked:group-data-active:bg-atl-cyan",
            )}
        >
            {props.icon && (
                <span
                    aria-hidden={"true"}
                    className={clsx(
                        "border-atl-line bg-atl-void text-atl-frame flex size-9 shrink-0 items-center justify-center border *:size-5",
                        "group-data-hover:text-atl-cyan",
                        "group-data-checked:border-atl-on/40 group-data-checked:bg-atl-on group-data-checked:text-atl-cyan",
                    )}
                >
                    {props.icon}
                </span>
            )}
            <span className={"flex min-w-0 flex-1 flex-col gap-1"}>
                <span className={clsx(LABEL, "text-atl-mute group-data-checked:text-atl-on/75 truncate")}>
                    {props.label}
                </span>
                <span
                    className={clsx(
                        "font-atl-display text-lg/6 tracking-[0.06em] tabular-nums",
                        props.alert ? "text-atl-alert" : "text-atl-ink",
                        "group-data-checked:text-atl-on",
                    )}
                >
                    {props.count}
                </span>
            </span>
        </span>
    );
}

/**
 * The properties for {@link FilterTileGroup}
 */
export type FilterTileGroupProps<T> = {
    /** The selected filter */
    value: T;
    /** Called with the newly selected filter */
    onChange: (value: T) => void;
    /** The tiles can't be selected right now */
    disabled?: boolean;
    /** Label for assistive technology, the group has no visible one */
    "aria-label"?: string;
    /** Layout classes for the group, replacing the default grid of two columns on phones */
    className?: string;
    /** The {@link FilterTile}s */
    children?: React.ReactNode;
};

/**
 * A strip of {@link FilterTile}s of which one is selected, two columns on phones
 *
 * A radio group: arrow keys move between the tiles.
 *
 * @example
 * ```tsx
 * <FilterTileGroup value={filter} onChange={setFilter} aria-label={"Filter devices"}>
 *   <FilterTile value={"all"} icon={<Squares2X2Icon />} label={"All"} count={24} />
 *   <FilterTile value={"offline"} icon={<SignalSlashIcon />} label={"Offline"} count={2} alert={true} />
 * </FilterTileGroup>
 * ```
 */
export function FilterTileGroup<T>(props: FilterTileGroupProps<T>) {
    return (
        <Headless.RadioGroup
            value={props.value}
            onChange={props.onChange}
            disabled={props.disabled}
            aria-label={props["aria-label"]}
            className={props.className ?? "grid grid-cols-2 gap-3 sm:grid-cols-[repeat(auto-fill,minmax(11rem,1fr))]"}
        >
            {props.children}
        </Headless.RadioGroup>
    );
}

/**
 * The properties for {@link FilterTile}
 */
export type FilterTileProps<T> = {
    /** The filter selecting this tile yields */
    value: T;
    /** This tile can't be selected right now */
    disabled?: boolean;
} & TileContentProps;

/**
 * A filter shown with its count, like a {@link Stat} you can tap; selected it fills teal
 *
 * Place it in a {@link FilterTileGroup}. Reach for it when every option has a count worth the room;
 * for a denser control use a {@link SegmentedControl}.
 */
export function FilterTile<T>(props: FilterTileProps<T>) {
    const { value, disabled, ...content } = props;

    return (
        <Headless.Radio value={value} disabled={disabled} className={FRAME}>
            <TileContent {...content} />
        </Headless.Radio>
    );
}

/**
 * The properties for {@link CheckboxFilterTile}
 */
export type CheckboxFilterTileProps = {
    /** The filter is on */
    checked: boolean;
    /** Called with the new state when the tile is tapped */
    onChange: (checked: boolean) => void;
    /** The tile can't be toggled right now */
    disabled?: boolean;
} & TileContentProps;

/**
 * A {@link FilterTile} that toggles on its own, for filters that combine; on it fills teal
 *
 * A checkbox: space toggles it. Lay several out in a grid of your own.
 *
 * @example
 * ```tsx
 * <div className={"grid grid-cols-2 gap-3 sm:grid-cols-3"}>
 *   <CheckboxFilterTile checked={lights} onChange={setLights} icon={<LightBulbIcon />} label={"Lights"} count={12} />
 * </div>
 * ```
 */
export function CheckboxFilterTile(props: CheckboxFilterTileProps) {
    const { checked, onChange, disabled, ...content } = props;

    return (
        <Headless.Checkbox checked={checked} onChange={onChange} disabled={disabled} className={FRAME}>
            <TileContent {...content} />
        </Headless.Checkbox>
    );
}
