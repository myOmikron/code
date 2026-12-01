import * as Headless from "@headlessui/react";
import clsx from "clsx";
import type React from "react";

/**
 * Card classes shared by {@link FilterTile} and {@link CheckboxFilterTile}; the active state comes from headlessui's
 * `data-checked`
 */
const tileClassName = clsx(
    "group flex cursor-pointer items-center gap-3 rounded-(--radius-card) p-3 text-left transition-colors",
    "border border-zinc-950/5 bg-(--surface-card) data-hover:border-zinc-950/10 data-hover:bg-(--surface-muted) dark:border-white/10 dark:data-hover:border-white/20",
    "data-checked:border-(--color-brand-500) data-checked:bg-(--color-brand-50) data-checked:data-hover:bg-(--color-brand-100)",
    "dark:data-checked:border-(--color-brand-400)/40 dark:data-checked:bg-(--color-brand-900)/40 dark:data-checked:data-hover:bg-(--color-brand-900)/60",
    "focus:not-data-focus:outline-hidden data-focus:outline-2 data-focus:outline-offset-2 data-focus:outline-blue-500",
    "data-disabled:cursor-default data-disabled:opacity-50",
);

/**
 * The properties for {@link FilterTileContent}
 */
type FilterTileContentProps = {
    /** Leading icon, sized to 20px inside a 36px square */
    icon?: React.ReactNode;
    /** Short label describing the filter */
    label: React.ReactNode;
    /** Number of items matching the filter */
    count: React.ReactNode;
    /** Set the count in red, for a filter of what is due or broken */
    alert?: boolean;
};

/**
 * The inside of a filter tile: icon square, small label and large tabular count
 */
function FilterTileContent(props: FilterTileContentProps) {
    const { icon, label, count, alert } = props;
    return (
        <>
            {icon && (
                <div
                    aria-hidden={"true"}
                    className={clsx(
                        "inline-flex size-9 shrink-0 items-center justify-center rounded-(--radius-control) *:size-5",
                        "bg-(--color-brand-50) text-(--color-brand-600) dark:bg-(--color-brand-900)/40 dark:text-(--color-brand-300)",
                        "group-data-checked:bg-(--color-brand-600) group-data-checked:text-white dark:group-data-checked:bg-(--color-brand-600) dark:group-data-checked:text-white",
                    )}
                >
                    {icon}
                </div>
            )}
            <div className={"min-w-0 flex-1"}>
                <div
                    className={clsx(
                        "truncate text-xs/4 text-zinc-500 dark:text-zinc-400",
                        "group-data-checked:text-(--color-brand-700) dark:group-data-checked:text-(--color-brand-200)",
                    )}
                >
                    {label}
                </div>
                <div
                    className={clsx(
                        "text-lg font-semibold tabular-nums",
                        alert ? "text-red-600 dark:text-red-500" : "text-zinc-950 dark:text-white",
                    )}
                >
                    {count}
                </div>
            </div>
        </>
    );
}

/**
 * The properties for {@link FilterTileGroup}
 */
export type FilterTileGroupProps<T> = {
    /** The currently selected filter value */
    value: T;
    /** Called with the newly selected value */
    onChange: (value: T) => void;
    /** The tiles can't be selected right now */
    disabled?: boolean;
    /** Layout classes for the group, e.g. a grid */
    className?: string;
    /** The {@link FilterTile}s of this group */
    children: React.ReactNode;
    /** Accessible label for the radio group */
    "aria-label"?: string;
};

/**
 * Groups mutually exclusive {@link FilterTile}s. Built on `Headless.RadioGroup`, so it exposes `role="radiogroup"`
 * and arrow-key navigation between the tiles.
 *
 * @example
 * ```tsx
 * <FilterTileGroup
 *     value={filter}
 *     onChange={setFilter}
 *     aria-label={t("accessibility.filter-by-kind")}
 *     className={"grid grid-cols-2 gap-3 sm:grid-cols-4"}
 * >
 *     <FilterTile value={"all"} icon={<Squares2X2Icon />} label={t("label.all")} count={120} />
 *     <FilterTile value={"servers"} icon={<ServerStackIcon />} label={t("label.servers")} count={42} />
 * </FilterTileGroup>
 * ```
 */
export function FilterTileGroup<T>(props: FilterTileGroupProps<T>) {
    const { value, onChange, className, children, ...rest } = props;
    return (
        <Headless.RadioGroup value={value} onChange={onChange} className={className} {...rest}>
            {children}
        </Headless.RadioGroup>
    );
}

/**
 * The properties for {@link FilterTile}
 */
export type FilterTileProps<T> = {
    /** The filter value this tile selects */
    value: T;
    /** This tile can't be selected right now */
    disabled?: boolean;
} & FilterTileContentProps;

/**
 * A filter option drawn like a {@link StatTile} (icon square, small label, large tabular count), so it can sit in a
 * stat strip. Must be placed inside a {@link FilterTileGroup}; built on `Headless.Radio`, so it exposes `role="radio"`
 * and `aria-checked`.
 *
 * Only reach for filter tiles when every option has a `count` and the counts are worth the vertical space; for a
 * denser control use a `FilterChip` or a dropdown inside a `FilterBar`.
 */
export function FilterTile<T>(props: FilterTileProps<T>) {
    const { value, disabled, ...content } = props;
    return (
        <Headless.Radio value={value} disabled={disabled} className={tileClassName}>
            <FilterTileContent {...content} />
        </Headless.Radio>
    );
}

/**
 * The properties for {@link CheckboxFilterTile}
 */
export type CheckboxFilterTileProps = {
    /** Whether this tile's filter is currently enabled */
    checked: boolean;
    /** Called with the new checked state when the tile is toggled */
    onChange: (checked: boolean) => void;
    /** The tile can't be toggled right now */
    disabled?: boolean;
} & FilterTileContentProps;

/**
 * A {@link FilterTile}-styled toggle with checkbox semantics: several tiles can be enabled independently. Built on
 * `Headless.Checkbox`, so it exposes `role="checkbox"`, `aria-checked` and toggling with the space key.
 *
 * @example
 * ```tsx
 * <div className={"grid grid-cols-2 gap-3 sm:grid-cols-4"}>
 *     <CheckboxFilterTile
 *         checked={showServers}
 *         onChange={setShowServers}
 *         icon={<ServerStackIcon />}
 *         label={t("label.servers")}
 *         count={42}
 *     />
 * </div>
 * ```
 */
export function CheckboxFilterTile(props: CheckboxFilterTileProps) {
    const { checked, onChange, disabled, ...content } = props;
    return (
        <Headless.Checkbox checked={checked} onChange={onChange} disabled={disabled} className={tileClassName}>
            <FilterTileContent {...content} />
        </Headless.Checkbox>
    );
}
