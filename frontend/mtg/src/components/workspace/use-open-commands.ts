import { RectangleStackIcon, Square3Stack3DIcon } from "@heroicons/react/20/solid";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { useKnownDecks } from "src/components/workspace/use-known-decks";
import { useOpenPlace, useWorkspace, useWorkspaceState } from "src/context/workspace-context";
import { blockGroups } from "src/workspace/block-groups";
import type { BlockGroup } from "src/workspace/block-groups";
import { BLOCKS, pointerlessBlocks } from "src/workspace/blocks";
import { collectionPlace } from "src/workspace/collection/collection-place";
import { collectionsQuery } from "src/workspace/collection/collection-queries";
import type { Command } from "src/workspace/commands";
import { deckPlace } from "src/workspace/deck-place";
import { subjectKey } from "src/workspace/subjects";
import type { OpenOptions } from "src/workspace/workspace-store";

/** What can be opened by typing */
export type OpenCommands = {
    /** The building blocks, grouped by the deck or collection they show */
    blocks: Array<Command>;
    /** The reader's decks and collections */
    subjects: Array<Command>;
};

/**
 * Everything the "+" menu and the command palette can open
 *
 * @param options where it opens
 * @param atFirst how many decks and how many collections are listed before anything is typed
 *
 * @returns the entries
 */
export function useOpenCommands(options: OpenOptions, atFirst: number): OpenCommands {
    const [t] = useTranslation("workspace");
    const [tg] = useTranslation();
    const { store, account } = useWorkspace();
    const actives = useWorkspaceState((state) => state.actives);
    const known = useWorkspaceState((state) => state.subjects);
    const openPlace = useOpenPlace();
    const decks = useKnownDecks() ?? [];
    const collections = useQuery(collectionsQuery).data ?? [];

    /**
     * The heading of a group, which says whose Tabs are listed there
     *
     * @param group the group
     * @param group.subject the deck or collection it is about
     * @param group.name the name of that
     *
     * @returns the kind and the name
     */
    function headingOf({ subject, name }: BlockGroup): string {
        if (subject === null) return t("heading.general-tabs");
        if (subject.kind === "deck") return name === null ? t("heading.active-deck") : t("heading.deck-tabs", { name });
        return name === null ? t("heading.active-collection") : t("heading.collection-tabs", { name });
    }

    return {
        blocks: blockGroups(store.phone ? pointerlessBlocks() : BLOCKS, { account, actives, subjects: known }).flatMap(
            (group) =>
                group.blocks.map((block) => ({
                    id: `block:${block.id}:${group.subject === null ? "" : subjectKey(group.subject)}`,
                    group: headingOf(group),
                    label: block.title(tg),
                    icon: block.icon,
                    run: () => void store.openBlock(block.id, { ...options, about: group.subject }),
                })),
        ),
        subjects: [
            ...decks.map(({ uuid, name, role, owner }) => ({
                id: `deck:${uuid}`,
                group: t("heading.decks"),
                label: name,
                hint: owner ?? undefined,
                icon: RectangleStackIcon,
                atFirst,
                run: () => openPlace(deckPlace(uuid, role), { ...options, info: { name, role } }),
            })),
            ...collections.map(({ collection: { uuid, name } }) => ({
                id: `collection:${uuid}`,
                group: t("heading.collections"),
                label: name,
                icon: Square3Stack3DIcon,
                atFirst,
                run: () => openPlace(collectionPlace(uuid), { ...options, info: { name } }),
            })),
        ],
    };
}
