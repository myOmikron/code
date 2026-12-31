import { PlusCircleIcon } from "@heroicons/react/20/solid";
import { lazy } from "react";
import { defineBlock } from "src/workspace/building-block";
import { offeredTo } from "src/workspace/deck/deck-offer";

const offeredToEditors = offeredTo("edit");

export default defineBlock({
    id: "add-cards",
    order: 110,
    subject: { kinds: ["deck", "collection"], areas: ["own", "collaborating"], binding: "following" },
    icon: PlusCircleIcon,
    title: (tg) => tg("label.tab-add-cards"),
    component: lazy(async () => ({
        default: (await import("src/components/workspace/blocks/add-cards-tab")).AddCardsTab,
    })),
    dock: "right",
    start: "right",
    startOrder: 30,
    offered: (context) =>
        context.subject?.kind === "collection" ? context.subject.area === "own" : offeredToEditors(context),
});
