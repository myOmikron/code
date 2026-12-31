import { Square3Stack3DIcon } from "@heroicons/react/20/solid";
import { lazy } from "react";
import { defineBlock } from "src/workspace/building-block";

export default defineBlock({
    id: "collection-cards",
    order: 210,
    subject: { kinds: ["collection"], areas: ["own"], binding: "bound", view: "cards", index: true },
    icon: Square3Stack3DIcon,
    title: (tg) => tg("label.tab-collection-cards"),
    menuTitle: (tg) => tg("label.tab-collection-cards-menu"),
    component: lazy(async () => ({
        default: (await import("src/components/workspace/blocks/collection-cards-tab")).CollectionCardsTab,
    })),
    dock: "middle",
});
