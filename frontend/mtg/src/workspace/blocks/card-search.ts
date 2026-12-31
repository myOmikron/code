import { MagnifyingGlassIcon } from "@heroicons/react/20/solid";
import { lazy } from "react";
import { defineBlock } from "src/workspace/building-block";

export default defineBlock({
    id: "card-search",
    order: 60,
    icon: MagnifyingGlassIcon,
    title: (tg) => tg("label.tab-card-search"),
    component: lazy(async () => ({
        default: (await import("src/components/workspace/blocks/missing-area-tab")).MissingAreaTab,
    })),
    dock: "left",
    start: "left",
    navigation: { order: 60 },
    browses: true,
    classic: "/decks",
});
