import { Square3Stack3DIcon } from "@heroicons/react/20/solid";
import { lazy } from "react";
import { defineBlock } from "src/workspace/building-block";
import { firstPageTail } from "src/workspace/collection/collection-tab-view";

export default defineBlock({
    id: "collection-cards",
    order: 105,
    subject: { kinds: ["collection"], areas: ["own"], binding: "bound", view: "cards", index: true },
    icon: Square3Stack3DIcon,
    title: (tg) => tg("label.tab-collection-cards"),
    component: lazy(async () => ({
        default: (await import("src/components/workspace/blocks/collection-cards-tab")).CollectionCardsTab,
    })),
    dock: "middle",
    firstPage: firstPageTail,
});
