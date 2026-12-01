import {
    CheckboxFilterTile as CatalystCheckboxFilterTile,
    FilterTile as CatalystFilterTile,
    FilterTileGroup as CatalystFilterTileGroup,
    type CheckboxFilterTileProps,
    type FilterTileGroupProps,
    type FilterTileProps,
} from "../base/filter-tile.tsx";
import {
    CheckboxFilterTile as AtlantisCheckboxFilterTile,
    FilterTile as AtlantisFilterTile,
    FilterTileGroup as AtlantisFilterTileGroup,
} from "../atlantis/filter-tile.tsx";
import { themed } from "../../theme/themed.tsx";
import { useLook } from "../../theme/theme-provider.tsx";

export type { CheckboxFilterTileProps, FilterTileGroupProps, FilterTileProps };

/**
 * Groups mutually exclusive {@link FilterTile}s as a radio group, arrow keys move between them
 *
 * `className` lays the tiles out; without one the Catalyst look leaves them unarranged and the
 * Atlantis look sets them in a grid.
 *
 * @example
 * ```tsx
 * <FilterTileGroup value={filter} onChange={setFilter} aria-label={t("accessibility.filter-by-kind")}
 *     className={"grid grid-cols-2 gap-3 sm:grid-cols-4"}>
 *     <FilterTile value={"all"} icon={<Squares2X2Icon />} label={t("label.all")} count={120} />
 *     <FilterTile value={"offline"} icon={<SignalSlashIcon />} label={t("label.offline")} count={2} alert={true} />
 * </FilterTileGroup>
 * ```
 *
 * @param props the properties of the group
 * @returns the group in the current look
 */
export function FilterTileGroup<T>(props: FilterTileGroupProps<T>) {
    return useLook() === "atlantis" ? <AtlantisFilterTileGroup {...props} /> : <CatalystFilterTileGroup {...props} />;
}

/**
 * A filter shown with its count, like a stat you can tap; place it in a {@link FilterTileGroup}
 *
 * @param props the properties of the tile
 * @returns the tile in the current look
 */
export function FilterTile<T>(props: FilterTileProps<T>) {
    return useLook() === "atlantis" ? <AtlantisFilterTile {...props} /> : <CatalystFilterTile {...props} />;
}

/**
 * A {@link FilterTile} that toggles on its own, for filters that combine
 */
export const CheckboxFilterTile = themed<CheckboxFilterTileProps>("CheckboxFilterTile", {
    catalyst: CatalystCheckboxFilterTile,
    atlantis: AtlantisCheckboxFilterTile,
});
