import { EyeIcon } from "@heroicons/react/20/solid";
import { lazy } from "react";
import { defineBlock } from "src/workspace/building-block";

export default defineBlock({
    id: "card-preview",
    order: 36,
    icon: EyeIcon,
    title: (tg) => tg("label.tab-card-preview"),
    component: lazy(async () => ({
        default: (await import("src/components/workspace/blocks/card-preview-tab")).CardPreviewTab,
    })),
    dock: "right",
    start: "right",
    startOrder: 5,
    joins: true,
    single: true,
    needsPointer: true,
});
