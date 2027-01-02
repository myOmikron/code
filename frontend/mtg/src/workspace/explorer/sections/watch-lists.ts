import { lazy } from "react";
import { defineSection } from "src/workspace/explorer/section";

export default defineSection({
    id: "watch-lists",
    order: 30,
    path: "/watch-lists",
    replaces: ["watch-lists"],
    component: lazy(async () => ({
        default: (await import("src/components/workspace/explorer/watch-list-section")).WatchListSection,
    })),
});
