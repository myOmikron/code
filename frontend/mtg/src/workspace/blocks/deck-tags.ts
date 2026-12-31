import { TagIcon } from "@heroicons/react/20/solid";
import { lazy } from "react";
import { defineBlock } from "src/workspace/building-block";

export default defineBlock({
    id: "deck-tags",
    order: 210,
    subject: { kinds: ["deck"], areas: ["own", "collaborating"], binding: "following" },
    icon: TagIcon,
    title: (tg) => tg("label.tab-deck-tags"),
    component: lazy(async () => ({
        default: (await import("src/components/workspace/blocks/deck-tags-tab")).DeckTagsTab,
    })),
    dock: "right",
});
