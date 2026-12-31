import { ArchiveBoxIcon } from "@heroicons/react/20/solid";
import { lazy } from "react";
import { defineBlock } from "src/workspace/building-block";

export default defineBlock({
    id: "collections",
    order: 30,
    icon: ArchiveBoxIcon,
    title: (tg) => tg("label.tab-collections"),
    component: lazy(async () => ({
        default: (await import("src/components/workspace/blocks/missing-area-tab")).MissingAreaTab,
    })),
    dock: "left",
    start: "left",
    navigation: { order: 30 },
    browses: true,
    classic: "/collections",
});
