import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/_menu/decks/$deckUuid/_deck/advisor_/combos")({
    beforeLoad: ({ params }) => {
        throw redirect({ to: "/decks/$deckUuid/advisor", params, state: true, replace: true });
    },
});
