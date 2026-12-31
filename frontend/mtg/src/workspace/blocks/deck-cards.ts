import { RectangleStackIcon } from "@heroicons/react/20/solid";
import { lazy } from "react";
import { defineBlock } from "src/workspace/building-block";

export default defineBlock({
    id: "deck-cards",
    order: 100,
    subject: { kinds: ["deck"], areas: ["own", "collaborating"], binding: "bound", view: "cards", index: true },
    icon: RectangleStackIcon,
    title: (tg) => tg("label.tab-deck-cards"),
    component: lazy(async () => ({
        default: (await import("src/components/workspace/blocks/deck-cards-tab")).DeckCardsTab,
    })),
    dock: "middle",
});
