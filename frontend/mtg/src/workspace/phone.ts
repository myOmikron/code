/**
 * How the Workspace lies on a phone.
 *
 * It is the same arrangement as anywhere, read differently: the middle has a single Tab group whose
 * Tab fills the screen, and the bottom edge is the sheet. The sheet has half the height while
 * nothing is maximized, and all of it while the bottom edge is. A maximized middle hides the bars.
 */

import type { Arrangement } from "src/workspace/arrangement";
import type { StoreBlock, WorkspaceState } from "src/workspace/workspace-store";

/** How high the sheet stands */
export type SheetHeight = "closed" | "half" | "full";

/** What lies on top of what, for the back button */
export type Layers = {
    /** The Tab of the full view, `null` where none is open */
    base: string | null;
    /** The Tab in the open sheet, `null` while it is closed */
    sheet: string | null;
    /** How many layers lie over the full view */
    count: number;
};

/**
 * Has the building blocks open where a phone has room: what lies right or at the bottom elsewhere in
 * the sheet, everything else in the full view. Navigation is in the bar, so only the middle is open
 * on a first start. What needs a pointer is left out.
 *
 * @param blocks the building blocks
 *
 * @returns the building blocks for a phone
 */
export function phoneBlocks<T extends StoreBlock>(blocks: Array<T>): Array<T> {
    return blocks
        .filter((block) => block.needsPointer !== true)
        .map((block) => ({
            ...block,
            dock: block.dock === "right" || block.dock === "bottom" ? "bottom" : "middle",
            start: block.start === "middle" ? "middle" : undefined,
        }));
}

/**
 * Whether the full view hides the bars around it
 *
 * @param arrangement the arrangement
 *
 * @returns whether it fills the screen
 */
export function fillsScreen(arrangement: Arrangement): boolean {
    const { maximized } = arrangement;
    return maximized !== null && "group" in maximized;
}

/**
 * How high the sheet stands
 *
 * @param arrangement the arrangement
 *
 * @returns its height
 */
export function sheetHeight(arrangement: Arrangement): SheetHeight {
    if (arrangement.edges.bottom.selected === null || fillsScreen(arrangement)) return "closed";
    return arrangement.maximized === null ? "half" : "full";
}

/**
 * What lies over the full view of a phone. Each layer has an entry of its own in the browser's
 * history, so that going back takes away the topmost one first.
 *
 * @param state the state of the Workspace
 * @param state.arrangement where its Tabs lie
 * @param state.overlay what lies over them
 *
 * @returns the layers
 */
export function layersOf({ arrangement, overlay }: Pick<WorkspaceState, "arrangement" | "overlay">): Layers {
    const [group] = arrangement.middle.children;
    const sheet = sheetHeight(arrangement) === "closed" ? null : arrangement.edges.bottom.selected;
    return {
        base: group?.kind === "group" ? group.selected : null,
        sheet,
        count: (sheet !== null || fillsScreen(arrangement) ? 1 : 0) + (overlay === null ? 0 : 1),
    };
}
