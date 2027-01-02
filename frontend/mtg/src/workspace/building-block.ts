/** What a building block of the Workspace declares about itself */

import type { ComponentType } from "react";
import type { DeckRole, MeResponse } from "src/api/generated";
import type { Translate } from "src/utils/translate";
import type { Tab } from "src/workspace/arrangement";
import type { SubjectRef } from "src/workspace/subjects";
import type { StoreBlock } from "src/workspace/workspace-store";

/** What decides whether a building block is offered in one group of the menus */
export type BlockContext = {
    /** The Account */
    account: MeResponse;
    /** The deck or collection the group is about, `null` for the general Tabs */
    subject: SubjectRef | null;
    /** The reader's role on that deck, `null` where it is no deck or not known */
    role: DeckRole | null;
};

/**
 * One building block: everything the Workspace knows about it.
 *
 * Declared once, in a file of its own in `src/workspace/blocks/`, which is all it takes to
 * have it in the "+" menu, the command palette and the URLs.
 */
export type BuildingBlock = StoreBlock & {
    /** The mark on its Tabs and in menus */
    icon: ComponentType<{ className?: string }>;
    /** What it is called, from the general namespace */
    title: (tg: Translate) => string;
    /**
     * Whether the menus list it under the general Tabs although it follows a deck or collection. Any
     * other block is listed under each kind it can show.
     */
    general?: boolean;
    /** What a Tab shows, best loaded with `lazy` */
    component: ComponentType;
    /**
     * Its rank in the navigation bar, left out for a block without an entry; `end` puts it at the far
     * end, `bar` into the bar of a phone, which has room for four
     */
    navigation?: { order: number; end?: boolean; bar?: boolean };
    /** Whether it is there to open other Tabs from, so that going back passes over it */
    browses?: boolean;
    /** The Classic page that stands in while the area is missing in the Workspace */
    classic?: "/tournaments";
    /** Whether the Account may use it, asked before it is offered in a menu */
    offered?: (context: BlockContext) => boolean;
};

/**
 * Declares a building block
 *
 * @param block the building block
 *
 * @returns the same, checked by the compiler
 */
export function defineBlock(block: BuildingBlock): BuildingBlock {
    return block;
}

/**
 * Whether the "+" menu and the command palette offer a building block in one of their groups
 *
 * @param block the building block
 * @param context who asks, and which deck or collection the group is about
 *
 * @returns whether it belongs into the group and can be opened from it
 */
export function isOffered(block: BuildingBlock, context: BlockContext): boolean {
    if (block.paths?.some((path) => path.includes("$")) === true) return false;
    const about = block.general === true ? undefined : block.subject;
    const { subject } = context;
    const belongs =
        about === undefined || subject === null
            ? about === undefined && subject === null
            : about.kinds.includes(subject.kind) && about.areas.includes(subject.area);
    return belongs && (block.offered?.(context) ?? true);
}

/**
 * What a Tab is called: its deck or collection first, then what it shows of it, then which one of
 * several it is
 *
 * @param block the Tab's building block
 * @param tab the Tab
 * @param subjectName the name of its deck or collection, `null` for a Tab without one
 * @param tg the general translator
 *
 * @returns the title
 */
export function titleOf(
    block: BuildingBlock,
    tab: Pick<Tab, "number">,
    subjectName: string | null,
    tg: Translate,
): string {
    const { number = 1 } = tab;
    const title = `${block.title(tg)}${number > 1 ? ` ${number}` : ""}`;
    return subjectName === null ? title : `${subjectName}: ${title}`;
}
