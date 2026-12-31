import { RectangleStackIcon } from "@heroicons/react/20/solid";
import { lazy } from "react";
import { defineBlock } from "src/workspace/building-block";

export default defineBlock({
    id: "deck-tree",
    order: 20,
    path: "/decks",
    icon: RectangleStackIcon,
    title: (tg) => tg("label.tab-decks"),
    component: lazy(async () => ({
        default: (await import("src/components/workspace/blocks/deck-tree-tab")).DeckTreeTab,
    })),
    dock: "left",
    start: "left",
    navigation: { order: 20, bar: true },
    browses: true,
});
