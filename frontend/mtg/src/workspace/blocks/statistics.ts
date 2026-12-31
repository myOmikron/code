import { ChartBarIcon } from "@heroicons/react/20/solid";
import { lazy } from "react";
import { defineBlock } from "src/workspace/building-block";

export default defineBlock({
    id: "statistics",
    order: 130,
    subject: {
        kinds: ["deck", "collection"],
        areas: ["own", "collaborating"],
        binding: "following",
        view: "statistics",
    },
    icon: ChartBarIcon,
    title: (tg) => tg("label.tab-statistics"),
    component: lazy(async () => ({
        default: (await import("src/components/workspace/blocks/statistics-tab")).StatisticsTab,
    })),
    dock: "bottom",
    start: "bottom",
});
