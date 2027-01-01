/** Every building block of the Workspace, collected from the files in `src/workspace/blocks/` */

import type { BuildingBlock } from "src/workspace/building-block";

const files = import.meta.glob<{ default: BuildingBlock }>("./blocks/*.ts", { eager: true });

/** The building blocks in the order menus list them */
export const BLOCKS: Array<BuildingBlock> = Object.values(files)
    .map((file) => file.default)
    .sort((a, b) => a.order - b.order);

/** A building block with an entry in the navigation */
export type NavigationBlock = BuildingBlock & Required<Pick<BuildingBlock, "navigation">>;

/** @returns the building blocks with an entry in the navigation, in its order */
export function navigationBlocks(): Array<NavigationBlock> {
    return BLOCKS.filter((block): block is NavigationBlock => block.navigation !== undefined).sort(
        (a, b) => a.navigation.order - b.navigation.order,
    );
}

/** @returns the building blocks that are of use on a phone, in the order menus list them */
export function pointerlessBlocks(): Array<BuildingBlock> {
    return BLOCKS.filter((block) => block.needsPointer !== true);
}

const byId = new Map(BLOCKS.map((block) => [block.id, block]));

/**
 * Finds a building block
 *
 * @param id its id
 *
 * @returns the block, `undefined` for an id no block has
 */
export function blockById(id: string): BuildingBlock | undefined {
    return byId.get(id);
}
