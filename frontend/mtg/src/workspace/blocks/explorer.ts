import { FolderOpenIcon } from "@heroicons/react/20/solid";
import { lazy } from "react";
import { defineBlock } from "src/workspace/building-block";
import { SECTIONS } from "src/workspace/explorer/sections";

export default defineBlock({
    id: "explorer",
    order: 20,
    paths: SECTIONS.map((section) => section.path),
    replaces: SECTIONS.flatMap((section) => section.replaces),
    icon: FolderOpenIcon,
    title: (tg) => tg("label.tab-explorer"),
    component: lazy(async () => ({
        default: (await import("src/components/workspace/blocks/explorer-tab")).ExplorerTab,
    })),
    dock: "left",
    start: "left",
    navigation: { order: 20, bar: true },
    browses: true,
});
