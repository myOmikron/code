import type { WatchListOverviewResponse } from "src/api/generated";
import type { ExplorerSearch } from "src/workspace/explorer/search";

/**
 * The Watch lists a search leaves in the Explorer
 *
 * @param lists every Watch list of the reader
 * @param search the search
 *
 * @returns those whose name matches, in the order they came
 */
export function foundWatchLists(
    lists: Array<WatchListOverviewResponse>,
    search: ExplorerSearch,
): Array<WatchListOverviewResponse> {
    return lists.filter(({ list }) => search.finds(list.name));
}
