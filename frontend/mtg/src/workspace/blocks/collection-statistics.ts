import { ChartPieIcon } from "@heroicons/react/20/solid";
import { lazy } from "react";
import { defineBlock } from "src/workspace/building-block";

export default defineBlock({
    id: "collection-statistics",
    order: 220,
    subject: { kinds: ["collection"], areas: ["own"], binding: "following", view: "statistics" },
    icon: ChartPieIcon,
    title: (tg) => tg("label.tab-collection-statistics"),
    component: lazy(async () => ({
        default: (await import("src/components/workspace/blocks/collection-statistics-tab")).CollectionStatisticsTab,
    })),
    dock: "middle",
});
