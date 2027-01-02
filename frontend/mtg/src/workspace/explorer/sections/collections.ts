import { lazy } from "react";
import { defineSection } from "src/workspace/explorer/section";

export default defineSection({
    id: "collections",
    order: 20,
    path: "/collections",
    replaces: ["collections"],
    component: lazy(async () => ({
        default: (await import("src/components/workspace/explorer/collection-section")).CollectionSection,
    })),
});
