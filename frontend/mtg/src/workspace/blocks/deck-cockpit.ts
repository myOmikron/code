import { AdjustmentsHorizontalIcon } from "@heroicons/react/20/solid";
import { lazy } from "react";
import { defineBlock } from "src/workspace/building-block";
import { offeredTo } from "src/workspace/deck/deck-offer";

export default defineBlock({
    id: "deck-cockpit",
    order: 140,
    subject: { kinds: ["deck"], areas: ["own"], binding: "following", view: "advisor/cockpit" },
    icon: AdjustmentsHorizontalIcon,
    title: (tg) => tg("label.tab-deck-cockpit"),
    component: lazy(async () => ({
        default: (await import("src/components/workspace/blocks/deck-cockpit-tab")).DeckCockpitTab,
    })),
    dock: "right",
    offered: offeredTo("edit"),
});
