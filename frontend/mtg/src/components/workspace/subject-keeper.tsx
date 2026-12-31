import { useEffect, useMemo } from "react";
import { Api } from "src/api/api";
import { useKnownDecks } from "src/components/workspace/use-known-decks";
import { useWorkspace, useWorkspaceState } from "src/context/workspace-context";
import { doubtful } from "src/workspace/known-decks";
import type { KnownDeck } from "src/workspace/known-decks";
import { subjectKey } from "src/workspace/subjects";
import type { SubjectRef } from "src/workspace/subjects";

/** What the server already confirmed, for each reading of the lists */
const confirmed = new WeakMap<Array<KnownDeck>, Set<string>>();

/**
 * Keeps the Tabs in line with the decks and collections there are: it names them, and drops
 * those of deleted or no longer accessible ones
 *
 * @returns nothing to see
 */
export function SubjectKeeper() {
    const { store } = useWorkspace();
    const known = useKnownDecks();
    const tabs = useWorkspaceState((state) => state.arrangement.tabs);
    const actives = useWorkspaceState((state) => state.actives);

    const keys = useMemo(() => {
        const refs = [actives.deck, actives.collection, ...Object.values(tabs).map((tab) => tab.subject)];
        const present = refs.filter((ref): ref is SubjectRef => ref !== null);
        return JSON.stringify([...new Map(present.map((ref) => [subjectKey(ref), ref])).values()]);
    }, [tabs, actives]);

    useEffect(() => {
        if (known === null) return;
        const refs = JSON.parse(keys) as Array<SubjectRef>;
        for (const ref of refs) {
            const deck = ref.kind === "deck" ? known.find((entry) => entry.uuid === ref.id) : undefined;
            if (deck !== undefined) store.describe(ref, { name: deck.name, role: deck.role });
        }

        const asked = confirmed.get(known) ?? new Set();
        confirmed.set(known, asked);
        const unsure = doubtful(refs, known).filter((ref) => !asked.has(subjectKey(ref)));
        for (const ref of unsure) asked.add(subjectKey(ref));
        const isGone = async (ref: SubjectRef) => {
            const area = ref.kind === "deck" ? Api.decks : Api.collections;
            return (await area.getIfThere(ref.id)) === null;
        };
        void Promise.all(unsure.map(async (ref) => ((await isGone(ref).catch(() => false)) ? [ref] : [])))
            .then((gone) => gone.flat())
            .then((gone) => {
                if (gone.length > 0) store.dropSubjects(gone);
            });
    }, [store, known, keys]);

    return null;
}
