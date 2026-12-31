import { IdentificationIcon } from "@heroicons/react/20/solid";
import { lazy } from "react";
import { defineBlock } from "src/workspace/building-block";

export default defineBlock({
    id: "card-details",
    order: 200,
    subject: {
        kinds: ["deck", "collection"],
        areas: ["own", "collaborating", "public", "shared"],
        binding: "following",
    },
    icon: IdentificationIcon,
    title: (tg) => tg("label.tab-card-details"),
    component: lazy(async () => ({
        default: (await import("src/components/workspace/blocks/card-details-tab")).CardDetailsTab,
    })),
    dock: "right",
    start: "right",
    startOrder: 20,
});
