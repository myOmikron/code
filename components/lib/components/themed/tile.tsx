import { Tile as CatalystTile, type TileProps } from "../base/tile.tsx";
import { Tile as ConsoleTile } from "../atlantis/tile.tsx";
import { themed } from "../../theme/themed.tsx";

export type { TileProps };

/**
 * A small tile: a head with the centred title, a tag below it, the content below that
 */
export const Tile = themed<TileProps>("Tile", { catalyst: CatalystTile, atlantis: ConsoleTile });
