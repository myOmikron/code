import { ClockIcon } from "@heroicons/react/20/solid";
import { lazy } from "react";
import { defineBlock } from "src/workspace/building-block";
import { offeredTo } from "src/workspace/deck/deck-offer";

export default defineBlock({
    id: "deck-history",
    order: 130,
    subject: { kinds: ["deck"], areas: ["own"], binding: "following", view: "history" },
    icon: ClockIcon,
    title: (tg) => tg("label.tab-deck-history"),
    component: lazy(async () => ({
        default: (await import("src/components/workspace/blocks/deck-history-tab")).DeckHistoryTab,
    })),
    offered: offeredTo("owner"),
    dock: "right",
});
