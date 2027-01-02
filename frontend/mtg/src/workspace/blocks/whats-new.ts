import { SparklesIcon } from "@heroicons/react/20/solid";
import { lazy } from "react";
import { defineBlock } from "src/workspace/building-block";

export default defineBlock({
    id: "whats-new",
    order: 900,
    paths: ["/whats-new"],
    icon: SparklesIcon,
    title: (tg) => tg("label.tab-whats-new"),
    component: lazy(async () => ({
        default: (await import("src/components/workspace/blocks/whats-new-tab")).WhatsNewTab,
    })),
    dock: "middle",
    navigation: { order: 10, end: true },
});
