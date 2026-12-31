import { RectangleGroupIcon } from "@heroicons/react/20/solid";
import { lazy } from "react";
import { defineBlock } from "src/workspace/building-block";

export default defineBlock({
    id: "collection-on-loan",
    order: 230,
    subject: { kinds: ["collection"], areas: ["own"], binding: "following", view: "on-loan" },
    icon: RectangleGroupIcon,
    title: (tg) => tg("label.tab-collection-on-loan"),
    component: lazy(async () => ({
        default: (await import("src/components/workspace/blocks/collection-on-loan-tab")).CollectionOnLoanTab,
    })),
    dock: "right",
});
