import { PlayIcon } from "@heroicons/react/20/solid";
import { lazy } from "react";
import { defineBlock } from "src/workspace/building-block";
import { offeredTo } from "src/workspace/deck/deck-offer";

export default defineBlock({
    id: "deck-goldfish",
    order: 140,
    subject: { kinds: ["deck"], areas: ["own"], binding: "following", view: "goldfish" },
    icon: PlayIcon,
    title: (tg) => tg("label.tab-deck-goldfish"),
    component: lazy(async () => ({
        default: (await import("src/components/workspace/blocks/deck-goldfish-tab")).DeckGoldfishTab,
    })),
    offered: offeredTo("edit"),
    dock: "middle",
    parallel: true,
});
