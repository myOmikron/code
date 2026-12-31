import { describe, expect, it } from "vitest";
import type { DeckRole, MeResponse } from "src/api/generated";
import deckCards from "src/workspace/blocks/deck-cards";
import deckGoldfish from "src/workspace/blocks/deck-goldfish";
import deckHistory from "src/workspace/blocks/deck-history";
import deckPhysical from "src/workspace/blocks/deck-physical";
import deckStatistics from "src/workspace/blocks/deck-statistics";
import { isOffered } from "src/workspace/building-block";
import type { BuildingBlock } from "src/workspace/building-block";
import { offeredTo } from "src/workspace/deck/deck-offer";
import type { SubjectArea } from "src/workspace/subjects";

const account = { uuid: "me", username: "me", role: "Member" } as MeResponse;
const context = (role: DeckRole | null, area: SubjectArea = "own") => ({
    account,
    role,
    subject: { kind: "deck" as const, area, id: "a" },
});
const block = (extra: Partial<BuildingBlock>): BuildingBlock => ({
    ...deckCards,
    subject: { kinds: ["deck"], areas: ["own", "collaborating"], binding: "following" },
    ...extra,
});
const roles: Array<DeckRole | null> = ["Owner", "Editor", "Viewer", null];
const offeredRoles = (offer: BuildingBlock) => roles.map((role) => isOffered(offer, context(role)));

describe("the + menu for a deck", () => {
    it("has the cards for every role", () => {
        expect(offeredRoles(deckCards)).toEqual([true, true, true, true]);
        expect(isOffered(deckCards, context("Viewer", "collaborating"))).toBe(true);
    });

    it("leaves out what the reader's role does not allow", () => {
        expect(offeredRoles(block({ offered: offeredTo("owner") }))).toEqual([true, false, false, false]);
        expect(offeredRoles(block({ offered: offeredTo("edit") }))).toEqual([true, true, false, false]);
    });

    it("has the statistics for every role, the game and the Physical deck for editors, the history for the owner", () => {
        expect(offeredRoles(deckStatistics)).toEqual([true, true, true, true]);
        expect(isOffered(deckStatistics, context("Viewer", "collaborating"))).toBe(true);
        expect(offeredRoles(deckGoldfish)).toEqual([true, true, false, false]);
        expect(offeredRoles(deckPhysical)).toEqual([true, true, false, false]);
        expect(offeredRoles(deckHistory)).toEqual([true, false, false, false]);
    });

    it("offers a following block before a deck is active", () => {
        const offer = block({ offered: offeredTo("owner") });
        expect(isOffered(offer, { account, role: null, subject: null })).toBe(true);
    });
});
