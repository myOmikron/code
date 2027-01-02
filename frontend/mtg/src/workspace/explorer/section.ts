import type { ComponentType } from "react";

/**
 * One section of the Explorer, declared once in a file of its own in `src/workspace/explorer/sections/`.
 * That is all it takes to have it in the list, to have its path lead there and to have the stored Tabs
 * of the blocks it replaces become the Explorer.
 */
export type ExplorerSection = {
    /** Tells it apart from the others */
    id: string;
    /** Its rank in the list, the lowest is on top */
    order: number;
    /** The URL of the list it stands for, which opens the Explorer at this section */
    path: string;
    /** The ids of the building blocks that showed the same before there was the Explorer */
    replaces: Array<string>;
    /** What it shows, best loaded with `lazy`: a `SectionFrame` with its rows */
    component: ComponentType;
};

/**
 * Declares a section of the Explorer
 *
 * @param section the section
 *
 * @returns the same, checked by the compiler
 */
export function defineSection(section: ExplorerSection): ExplorerSection {
    return section;
}

/**
 * What a section is remembered by where it is folded shut, among the ids of the folders
 *
 * @param id the section
 *
 * @returns the key
 */
export function sectionKey(id: string): string {
    return `explorer:${id}`;
}
