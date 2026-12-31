import { TagIcon } from "@heroicons/react/20/solid";
import { lazy } from "react";
import { defineBlock } from "src/workspace/building-block";

export default defineBlock({
    id: "tags",
    order: 120,
    subject: { kinds: ["deck", "collection"], areas: ["own", "collaborating"], binding: "following" },
    icon: TagIcon,
    title: (tg) => tg("label.tab-tags"),
    component: lazy(async () => ({
        default: (await import("src/components/workspace/blocks/tags-tab")).TagsTab,
    })),
    dock: "right",
    start: "right",
    startOrder: 10,
});
