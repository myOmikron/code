import { expect, it } from "vitest";
import type { DeckOverviewResponse, SharedWithMeDeckResponse } from "src/api/generated";
import { doubtful, knownDecks } from "src/workspace/known-decks";
import type { SubjectRef } from "src/workspace/subjects";

const overview = (uuid: string, name: string) => ({ deck: { uuid, name } }) as DeckOverviewResponse;
const own = [overview("d1", "Elfen")];
const shared = [
    { overview: overview("d2", "Zombies"), level: "Viewer", owner_username: "mia" },
    { overview: overview("d3", "Drachen"), level: "Editor", owner_username: "mia" },
] as Array<SharedWithMeDeckResponse>;
const deck = (id: string, area: SubjectRef["area"] = "own"): SubjectRef => ({ kind: "deck", area, id });

it("knows the own and the shared decks with the reader's role", () => {
    expect(knownDecks(own, shared).map(({ uuid, name, role, owner }) => [uuid, name, role, owner])).toEqual([
        ["d1", "Elfen", "Owner", null],
        ["d2", "Zombies", "Viewer", "mia"],
        ["d3", "Drachen", "Editor", "mia"],
    ]);
});

it("doubts the decks neither list has, and never public or shared ones", () => {
    const refs = [deck("d1"), deck("d2", "collaborating"), deck("gone"), deck("p", "public"), deck("s", "shared")];
    expect(doubtful(refs, knownDecks(own, shared))).toEqual([deck("gone")]);
});

it("doubts every own collection, for which there is no list", () => {
    const box: SubjectRef = { kind: "collection", area: "own", id: "c1" };
    expect(doubtful([box], [])).toEqual([box]);
});
