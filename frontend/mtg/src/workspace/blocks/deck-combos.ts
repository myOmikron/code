import { LinkIcon } from "@heroicons/react/20/solid";
import { lazy } from "react";
import { defineBlock } from "src/workspace/building-block";
import { offeredTo } from "src/workspace/deck/deck-offer";

export default defineBlock({
    id: "deck-combos",
    order: 142,
    subject: { kinds: ["deck"], areas: ["own"], binding: "following", view: "advisor/combos" },
    icon: LinkIcon,
    title: (tg) => tg("label.tab-deck-combos"),
    component: lazy(async () => ({
        default: (await import("src/components/workspace/blocks/deck-combos-tab")).DeckCombosTab,
    })),
    dock: "middle",
    offered: offeredTo("edit"),
});
