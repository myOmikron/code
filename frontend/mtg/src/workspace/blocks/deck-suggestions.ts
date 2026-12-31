import { LightBulbIcon } from "@heroicons/react/20/solid";
import { lazy } from "react";
import { defineBlock } from "src/workspace/building-block";
import { offeredTo } from "src/workspace/deck/deck-offer";

export default defineBlock({
    id: "deck-suggestions",
    order: 141,
    subject: { kinds: ["deck"], areas: ["own"], binding: "following", view: "advisor" },
    icon: LightBulbIcon,
    title: (tg) => tg("label.tab-deck-suggestions"),
    component: lazy(async () => ({
        default: (await import("src/components/workspace/blocks/deck-suggestions-tab")).DeckSuggestionsTab,
    })),
    dock: "middle",
    offered: offeredTo("edit"),
});
