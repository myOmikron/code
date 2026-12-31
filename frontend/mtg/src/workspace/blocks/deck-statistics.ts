import { ChartBarIcon } from "@heroicons/react/20/solid";
import { lazy } from "react";
import { defineBlock } from "src/workspace/building-block";

export default defineBlock({
    id: "deck-statistics",
    order: 130,
    subject: { kinds: ["deck"], areas: ["own", "collaborating"], binding: "following", view: "statistics" },
    icon: ChartBarIcon,
    title: (tg) => tg("label.tab-deck-statistics"),
    component: lazy(async () => ({
        default: (await import("src/components/workspace/blocks/deck-statistics-tab")).DeckStatisticsTab,
    })),

    dock: "bottom",
});
