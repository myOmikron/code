import { lazy } from "react";
import { defineSection } from "src/workspace/explorer/section";

export default defineSection({
    id: "decks",
    order: 10,
    path: "/decks",
    replaces: ["deck-tree"],
    component: lazy(async () => ({
        default: (await import("src/components/workspace/explorer/deck-section")).DeckSection,
    })),
});
