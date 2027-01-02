import { HomeIcon } from "@heroicons/react/20/solid";
import { lazy } from "react";
import { defineBlock } from "src/workspace/building-block";

export default defineBlock({
    id: "home",
    order: 10,
    paths: ["/home"],
    icon: HomeIcon,
    title: (tg) => tg("label.tab-home"),
    component: lazy(async () => ({ default: (await import("src/components/workspace/blocks/home-tab")).HomeTab })),
    dock: "middle",
    start: "middle",
    navigation: { order: 10, bar: true },
});
