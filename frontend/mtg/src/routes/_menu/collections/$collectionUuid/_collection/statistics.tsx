import { createFileRoute } from "@tanstack/react-router";
import { Api } from "src/api/api";
import { CollectionStatistics } from "src/components/collection-statistics";
import { statsFromResponse } from "src/utils/collection-stats";

export const Route = createFileRoute("/_menu/collections/$collectionUuid/_collection/statistics")({
    // One request for everything on the page: the backend counts the whole
    // collection against its card catalog and answers with the finished
    // numbers, so no entry list and no Scryfall lookup ever happens here.
    loader: async ({ params }) => {
        const answer = await Api.collections.statisticsIfThere(params.collectionUuid);
        return { stats: answer === null ? null : statsFromResponse(answer) };
    },
    component: RouteComponent,
});

/**
 * What the collection is made of, in numbers
 *
 * @returns the page
 */
function RouteComponent() {
    const { stats } = Route.useLoaderData();
    return stats === null ? null : <CollectionStatistics stats={stats} />;
}
