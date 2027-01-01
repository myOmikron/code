import { describe, expect, it } from "vitest";
import type { DeckRole, MeResponse } from "src/api/generated";
import { blockGroups } from "src/workspace/block-groups";
import { BLOCKS } from "src/workspace/blocks";
import type { Actives, SubjectInfo } from "src/workspace/saved-workspace";
import { subjectKey } from "src/workspace/subjects";
import type { SubjectRef } from "src/workspace/subjects";

const account = { uuid: "me", username: "me", role: "Member" } as MeResponse;
const deck: SubjectRef = { kind: "deck", area: "own", id: "d1" };
const watched: SubjectRef = { ...deck, area: "collaborating" };
const collection: SubjectRef = { kind: "collection", area: "own", id: "c1" };

/**
 * What the menus list
 *
 * @param actives what is active
 * @param role the reader's role on the active deck
 *
 * @returns the names of the groups with the ids of their blocks
 */
function listed(actives: Partial<Actives>, role?: DeckRole) {
    const subjects: Record<string, SubjectInfo> = { [subjectKey(collection)]: { name: "Ordner" } };
    if (actives.deck) subjects[subjectKey(actives.deck)] = { name: "Elfen", role };
    const all = { deck: null, collection: null, last: null, ...actives };
    return blockGroups(BLOCKS, { account, actives: all, subjects }).map(({ subject, name, blocks }) => ({
        group: subject === null ? "general" : `${subject.kind} ${name}`,
        blocks: blocks.map((block) => block.id),
    }));
}

describe("the groups of the menus", () => {
    it("list what belongs to the active deck, to the active collection and to neither", () => {
        expect(listed({ deck, collection, last: "deck" }, "Owner")).toEqual([
            {
                group: "deck Elfen",
                blocks: [
                    "deck-cards",
                    "add-cards",
                    "card-details",
                    "tags",
                    "statistics",
                    "deck-goldfish",
                    "deck-cockpit",
                    "deck-suggestions",
                    "deck-combos",
                    "deck-history",
                    "deck-physical",
                ],
            },
            {
                group: "collection Ordner",
                blocks: ["collection-cards", "add-cards", "card-details", "tags", "statistics", "collection-on-loan"],
            },
            {
                group: "general",
                blocks: [
                    "home",
                    "deck-tree",
                    "collections",
                    "card-search",
                    "card-preview",
                    "watch-lists",
                    "tournaments",
                    "whats-new",
                ],
            },
        ]);
    });

    const names = (actives: Partial<Actives>) => listed(actives, "Owner").map(({ group }) => group);

    it("have what was active last on top and the general Tabs at the end", () => {
        expect(names({ deck, collection, last: "deck" })).toEqual(["deck Elfen", "collection Ordner", "general"]);
        expect(names({ deck, collection, last: "collection" })).toEqual(["collection Ordner", "deck Elfen", "general"]);
    });

    it("leave out the kind of which nothing is active", () => {
        expect(names({ deck, last: "deck" })).toEqual(["deck Elfen", "general"]);
        expect(names({ collection, last: "collection" })).toEqual(["collection Ordner", "general"]);
        expect(names({})).toEqual(["general"]);
    });

    it("ask for the rights on their own deck, whatever was active last", () => {
        const onDeck = (ref: SubjectRef, role: DeckRole) =>
            listed({ deck: ref, collection, last: "collection" }, role).find(({ group }) => group === "deck Elfen")
                ?.blocks;
        const read = ["deck-cards", "card-details", "tags", "statistics"];
        expect(onDeck(watched, "Viewer")).toEqual(read);
        const edited = onDeck(deck, "Editor");
        expect(edited).toEqual(expect.arrayContaining([...read, "add-cards", "deck-goldfish", "deck-suggestions"]));
        expect(edited).not.toContain("deck-history");
        expect(onDeck(deck, "Owner")).toContain("deck-history");
    });

    it("offer a Viewer of the deck adding cards to their own collection", () => {
        const groups = listed({ deck: watched, collection, last: "deck" }, "Viewer");
        expect(groups.map(({ blocks }) => blocks.includes("add-cards"))).toEqual([false, true, false]);
    });

    it("know no name before the deck was loaded", () => {
        const actives: Actives = { deck, collection: null, last: "deck" };
        expect(blockGroups(BLOCKS, { account, actives, subjects: {} })[0]).toMatchObject({ subject: deck, name: null });
    });
});
