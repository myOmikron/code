/** The groups in which the "+" menu and the command palette list the building blocks */

import type { MeResponse } from "src/api/generated";
import { isOffered } from "src/workspace/building-block";
import type { BuildingBlock } from "src/workspace/building-block";
import type { Actives, SubjectInfo } from "src/workspace/saved-workspace";
import { subjectKey } from "src/workspace/subjects";
import type { SubjectRef } from "src/workspace/subjects";

/** What decides which groups there are and what they offer */
export type GroupContext = {
    /** The Account */
    account: MeResponse;
    /** The Active deck, the active collection, and which of the two was last */
    actives: Actives;
    /** What is known about decks and collections, by {@link subjectKey} */
    subjects: Record<string, SubjectInfo>;
};

/** The building blocks that show the same deck or collection, or none */
export type BlockGroup = {
    /** The deck or collection, `null` for the general Tabs */
    subject: SubjectRef | null;
    /** Its name, `null` for the general Tabs and while it is not known */
    name: string | null;
    /** What is offered there, in the order of the menus */
    blocks: Array<BuildingBlock>;
};

/**
 * Groups the building blocks by what their Tabs show: the active deck and the active collection,
 * whichever was active last on top, then the general Tabs. A block for both kinds is in both groups.
 *
 * @param blocks the building blocks, in the order menus list them
 * @param context who asks, and what is active
 * @param context.account the Account
 * @param context.actives the active deck and collection, and which was last
 * @param context.subjects what is known about them
 *
 * @returns the groups that offer something
 */
export function blockGroups(
    blocks: Array<BuildingBlock>,
    { account, actives, subjects }: GroupContext,
): Array<BlockGroup> {
    const { deck, collection, last } = actives;
    const active = (last === "collection" ? [collection, deck] : [deck, collection]).filter((ref) => ref !== null);
    return [...active, null]
        .map((subject): BlockGroup => {
            const { name = null, role = null } = (subject === null ? undefined : subjects[subjectKey(subject)]) ?? {};
            return { subject, name, blocks: blocks.filter((block) => isOffered(block, { account, subject, role })) };
        })
        .filter((group) => group.blocks.length > 0);
}
