/** What is folded shut opens while something that could go inside is held over it. */

import { canDrop } from "src/utils/folders";
import type { Dragged, FiledFolder } from "src/utils/folders";
import { fitsCollections } from "src/workspace/card-drop";
import type { HeldCard } from "src/workspace/card-drop";

/** The kinds of things the Explorer files in folders */
export type FiledKind = "deck" | "collection";

/** The things of one kind with their folders, as a section of the Explorer shows them */
export type FiledTree = {
    /** What is filed in it */
    holds: FiledKind;
    /** Its folders */
    folders: Array<FiledFolder>;
};

/** Something held over the Explorer: a deck, a collection, a folder of one of them, or a card */
export type Held =
    | Dragged<FiledKind>
    | {
          /** That it is a card */
          kind: "card";
          /** The card, `null` for a link to one from outside */
          card: HeldCard | null;
      };

/**
 * Whether a folded section or folder opens for what is held over it: only for what could go inside
 *
 * @param tree the section
 * @param held what is held
 * @param folder the folder it is held over, `null` for the section itself
 *
 * @returns whether it opens
 */
export function opensFor(tree: FiledTree, held: Held, folder: string | null): boolean {
    const { holds, folders } = tree;
    if (held.kind === "card") return holds === "deck" || held.card === null || fitsCollections(held.card);
    if (folder !== null) return canDrop(holds, held, folder, folders);
    return held.kind === holds || folders.some(({ uuid }) => uuid === held.uuid);
}
