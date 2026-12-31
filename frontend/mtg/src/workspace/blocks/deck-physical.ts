import { Square3Stack3DIcon } from "@heroicons/react/20/solid";
import { lazy } from "react";
import { defineBlock } from "src/workspace/building-block";
import { offeredTo } from "src/workspace/deck/deck-offer";

export default defineBlock({
    id: "deck-physical",
    order: 140,
    subject: { kinds: ["deck"], areas: ["own"], binding: "following", view: "physical-deck" },
    icon: Square3Stack3DIcon,
    title: (tg) => tg("label.tab-deck-physical"),
    component: lazy(async () => ({
        default: (await import("src/components/workspace/blocks/deck-physical-tab")).DeckPhysicalTab,
    })),
    offered: offeredTo("edit"),
    dock: "right",
});
