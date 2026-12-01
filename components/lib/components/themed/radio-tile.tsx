import {
    RadioTile as CatalystRadioTile,
    RadioTileGroup as CatalystRadioTileGroup,
    type RadioTileGroupProps,
    type RadioTileProps,
} from "../base/radio-tile.tsx";
import { RadioTile as AtlantisRadioTile, RadioTileGroup as AtlantisRadioTileGroup } from "../atlantis/radio-tile.tsx";
import { useLook } from "../../theme/theme-provider.tsx";

export type { RadioTileGroupProps, RadioTileProps };

/**
 * A grid of {@link RadioTile}s of which one can be selected, two columns on phones
 *
 * @example
 * ```tsx
 * <RadioTileGroup value={size} onChange={setSize}>
 *   <RadioTile value={"small"} icon={<UserIcon />} label="1–20" />
 *   <RadioTile value={"large"} icon={<UserGroupIcon />} label="More than 20" />
 * </RadioTileGroup>
 * ```
 *
 * @param props the properties of the group
 * @returns the group in the current look
 */
export function RadioTileGroup<T>(props: RadioTileGroupProps<T>) {
    return useLook() === "atlantis" ? <AtlantisRadioTileGroup {...props} /> : <CatalystRadioTileGroup {...props} />;
}

/**
 * A large radio button showing an icon above its label; place it in a {@link RadioTileGroup}
 *
 * @param props the properties of the tile
 * @returns the tile in the current look
 */
export function RadioTile<T>(props: RadioTileProps<T>) {
    return useLook() === "atlantis" ? <AtlantisRadioTile {...props} /> : <CatalystRadioTile {...props} />;
}
