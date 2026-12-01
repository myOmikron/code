import clsx from "clsx";
import {
    FilterBar,
    FilterBarControl,
    FilterBarSearch,
    FilterChip as CatalystFilterChip,
    FilterChipGroup,
    type FilterChipProps,
} from "../base/filter-bar.tsx";
import { FOCUS } from "../atlantis/shape.ts";
import { themed } from "../../theme/themed.tsx";

export type { FilterChipProps };
export { FilterBar, FilterBarControl, FilterBarSearch, FilterChipGroup };

/**
 * The Atlantis look of {@link FilterChip}: a framed cell, filled teal while active, its count in a cell of its own
 *
 * @param props the Catalyst properties
 * @returns the chip
 */
function AtlantisFilterChip(props: FilterChipProps) {
    const { active, icon, label, count, onClick, className } = props;

    return (
        <button
            type={"button"}
            onClick={onClick}
            aria-pressed={active}
            className={clsx(
                className,
                FOCUS,
                "inline-flex cursor-pointer items-center gap-2 border px-3 py-1.5 text-sm tracking-wider uppercase transition-colors duration-150",
                active
                    ? "border-atl-frame bg-atl-frame text-atl-on"
                    : "border-atl-edge text-atl-mute hover:border-atl-frame hover:text-atl-ink active:bg-atl-wash-high",
            )}
        >
            {icon && <span className={"size-4 *:size-4"}>{icon}</span>}
            <span>{label}</span>
            <span
                className={clsx(
                    "px-1.5 text-xs tabular-nums",
                    active ? "bg-atl-void/30 text-atl-on" : "bg-atl-wash text-atl-ink",
                )}
            >
                {count}
            </span>
        </button>
    );
}

/**
 * A toggle chip with a count, for one filter of a {@link FilterChipGroup}
 */
export const FilterChip = themed<FilterChipProps>("FilterChip", {
    catalyst: CatalystFilterChip,
    atlantis: AtlantisFilterChip,
});
