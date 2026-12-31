import { useQuery, useQueryClient } from "@tanstack/react-query";
import { notify } from "components";
import { useTranslation } from "react-i18next";
import { Api } from "src/api/api";
import type { DeckTagResponse } from "src/api/generated";
import type { DeckTagsManagerProps } from "src/components/deck-tags-manager";
import { useTabShown } from "src/context/workspace-context";
import { COLLECTION_KEY, TAGS_KEY } from "src/workspace/collection/collection-key";
import { tagsQuery } from "src/workspace/collection/collection-queries";
import { WORKSPACE_KEY } from "src/workspace/workspace-key";

/** The card-wide tags and the ways to change them */
export type CardTags = {
    /** The tags */
    tags: Array<DeckTagResponse>;
    /** Creates tags */
    onCreate: DeckTagsManagerProps["onCreate"];
    /** Changes a tag */
    onUpdate: DeckTagsManagerProps["onUpdate"];
    /** Deletes a tag, which takes it off every card */
    onDelete: DeckTagsManagerProps["onDelete"];
};

/**
 * The card-wide tags of the Account, which decks and collections share
 *
 * @returns the tags and the ways to change them
 */
export function useCardTags(): CardTags {
    const [t] = useTranslation("collection");
    const client = useQueryClient();
    const shown = useTabShown();
    const tags = useQuery({ ...tagsQuery, enabled: shown }).data ?? [];
    const refresh = async () => {
        await Promise.all(
            [TAGS_KEY, COLLECTION_KEY, [WORKSPACE_KEY, "deck"]].map((queryKey) =>
                client.invalidateQueries({ queryKey }),
            ),
        );
    };
    return {
        tags,
        onCreate: async (wanted) => {
            for (const { name, color, icon } of wanted) await Api.tags.create({ name, color, icon });
            notify.success(t("toast.tags-created", { count: wanted.length }));
            await refresh();
        },
        onUpdate: async (tag, name, color, icon) => {
            await Api.tags.update(tag.uuid, { name, color, icon });
            await refresh();
        },
        onDelete: async (tag) => {
            await Api.tags.delete(tag.uuid);
            notify.success(t("toast.tag-deleted", { name: tag.name }));
            await refresh();
        },
    };
}
