import { useOpenBlockFor } from "src/components/workspace/use-open-block-for";
import { useTabShortcuts } from "src/context/workspace-context";
import type { SubjectRef } from "src/workspace/subjects";

/** The Tabs of a collection, in the order of their keys */
const KEYED = ["collection-cards", "collection-on-loan", "collection-statistics"];

/**
 * Opens the other Tabs of a collection, also with the keys 1 to 3
 *
 * @param ref the collection
 * @param enabled whether the keys are live, e.g. `false` while a dialog is open
 *
 * @returns opens a building block for the collection and answers with its Tab
 */
export function useCollectionTabs(ref: SubjectRef, enabled = true): (block: string) => string {
    const openBlock = useOpenBlockFor(ref);
    useTabShortcuts(
        Object.fromEntries(KEYED.map((block, index) => [String(index + 1), () => void openBlock(block)])),
        enabled,
    );
    return openBlock;
}
