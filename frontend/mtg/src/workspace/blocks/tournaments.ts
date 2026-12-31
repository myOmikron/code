import { TrophyIcon } from "@heroicons/react/20/solid";
import { lazy } from "react";
import { defineBlock } from "src/workspace/building-block";

export default defineBlock({
    id: "tournaments",
    order: 50,
    icon: TrophyIcon,
    title: (tg) => tg("label.tab-tournaments"),
    component: lazy(async () => ({
        default: (await import("src/components/workspace/blocks/missing-area-tab")).MissingAreaTab,
    })),
    dock: "left",
    start: "left",
    navigation: { order: 50 },
    browses: true,
    classic: "/tournaments",
});
