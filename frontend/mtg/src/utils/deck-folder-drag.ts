/** {@link "src/utils/folder-drag"} for decks and deck folders */

import type { DeckFolderResponse } from "src/api/generated";
import type { Dragged } from "src/utils/deck-folders";
import { useFiledDrag } from "src/utils/folder-drag";
import type { FiledDrag } from "src/utils/folder-drag";

export { showLabel } from "src/utils/folder-drag";
export type { DragSource, DropTarget, PlaceFinder } from "src/utils/folder-drag";

/** What {@link useFolderDrag} hands back */
export type FolderDrag = FiledDrag<"deck">;

/**
 * Keeps track of the one deck or folder being dragged on a page.
 *
 * @param folders the account's folders
 * @param onMove puts what was dropped into its new folder, `null` for none
 *
 * @returns what to spread onto the elements taking part
 */
export function useFolderDrag(
    folders: Array<DeckFolderResponse>,
    onMove: (item: Dragged, into: string | null) => void,
): FolderDrag {
    return useFiledDrag("deck", folders, onMove);
}
