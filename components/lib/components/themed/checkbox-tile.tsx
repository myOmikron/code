import type React from "react";
import {
    CheckboxTile as CatalystCheckboxTile,
    CheckboxTileGroup as CatalystCheckboxTileGroup,
    type CheckboxTileProps,
} from "../base/checkbox-tile.tsx";
import {
    CheckboxTile as AtlantisCheckboxTile,
    CheckboxTileGroup as AtlantisCheckboxTileGroup,
} from "../atlantis/checkbox-tile.tsx";
import { themed } from "../../theme/themed.tsx";

export type { CheckboxTileProps };

/**
 * A grid of {@link CheckboxTile}s
 *
 * @example
 * ```tsx
 * <CheckboxTileGroup>
 *   <CheckboxTile checked={windows} onChange={setWindows} icon={<WindowsIcon />} label="Windows" />
 *   <CheckboxTile checked={linux} onChange={setLinux} icon={<LinuxIcon />} label="Linux" />
 * </CheckboxTileGroup>
 * ```
 */
export const CheckboxTileGroup = themed<React.ComponentPropsWithoutRef<"div">>("CheckboxTileGroup", {
    catalyst: CatalystCheckboxTileGroup,
    atlantis: AtlantisCheckboxTileGroup,
});

/**
 * A large checkbox showing an icon above its label; several tiles of a group can be checked
 */
export const CheckboxTile = themed<CheckboxTileProps>("CheckboxTile", {
    catalyst: CatalystCheckboxTile,
    atlantis: AtlantisCheckboxTile,
});
