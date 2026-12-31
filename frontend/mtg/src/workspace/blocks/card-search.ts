import { MagnifyingGlassIcon } from "@heroicons/react/20/solid";
import { lazy } from "react";
import { defineBlock } from "src/workspace/building-block";

export default defineBlock({
    id: "card-search",
    order: 35,
    subject: {
        kinds: ["deck", "collection"],
        areas: ["own", "collaborating", "public", "shared"],
        binding: "following",
    },
    general: true,
    icon: MagnifyingGlassIcon,
    title: (tg) => tg("label.tab-card-search"),
    component: lazy(async () => ({
        default: (await import("src/components/workspace/blocks/card-search-tab")).CardSearchTab,
    })),
    dock: "left",
    start: "left",
    navigation: { order: 60, bar: true },
});
