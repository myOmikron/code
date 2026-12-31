import { QueueListIcon } from "@heroicons/react/20/solid";
import { lazy } from "react";
import { defineBlock } from "src/workspace/building-block";

export default defineBlock({
    id: "watch-lists",
    order: 40,
    icon: QueueListIcon,
    title: (tg) => tg("label.tab-watch-lists"),
    component: lazy(async () => ({
        default: (await import("src/components/workspace/blocks/missing-area-tab")).MissingAreaTab,
    })),
    dock: "left",
    start: "left",
    navigation: { order: 40 },
    browses: true,
    classic: "/watch-lists",
});
