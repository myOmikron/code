/** Every section of the Explorer, collected from the files in `src/workspace/explorer/sections/` */

import type { ExplorerSection } from "src/workspace/explorer/section";

const files = import.meta.glob<{ default: ExplorerSection }>("./sections/*.ts", { eager: true });

/** The sections from top to bottom */
export const SECTIONS: Array<ExplorerSection> = Object.values(files)
    .map((file) => file.default)
    .sort((a, b) => a.order - b.order);

/**
 * The section a path of the Explorer stands for
 *
 * @param path the path
 *
 * @returns the section, `undefined` for a path that is none of theirs
 */
export function sectionAt(path: string): ExplorerSection | undefined {
    return SECTIONS.find((section) => section.path === path);
}
