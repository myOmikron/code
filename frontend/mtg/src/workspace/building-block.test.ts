import { describe, expect, it } from "vitest";
import type { MeResponse } from "src/api/generated";
import { isOffered, titleOf } from "src/workspace/building-block";
import type { BuildingBlock } from "src/workspace/building-block";

const block = (extra: Partial<BuildingBlock>): BuildingBlock => ({
    id: "x",
    order: 0,
    dock: "middle",
    icon: () => null,
    component: () => null,
    title: () => "Statistics",
    ...extra,
});
const account = { uuid: "me", username: "me", role: "Member" } as MeResponse;
const subject = { kinds: ["deck" as const], areas: ["own" as const], binding: "bound" as const, view: "cards" };
const own = { kind: "deck" as const, area: "own" as const, id: "a" };
const nobody = { account, subject: null, role: null };

describe("the + menu", () => {
    it("offers a block that stands on its own", () => {
        expect(isOffered(block({ paths: ["/home"] }), nobody)).toBe(true);
    });

    it("leaves out a block that only a link can open", () => {
        expect(isOffered(block({ paths: ["/watch-lists/$id"] }), nobody)).toBe(false);
    });

    it("offers a block only for a deck or collection it can show", () => {
        expect(isOffered(block({ subject }), nobody)).toBe(false);
        expect(isOffered(block({ subject }), { ...nobody, subject: own })).toBe(true);
        expect(isOffered(block({ subject }), { ...nobody, subject: { ...own, area: "shared" } })).toBe(false);
        expect(isOffered(block({ subject }), { ...nobody, subject: { ...own, kind: "collection" } })).toBe(false);
    });

    it("offers a general block once, although it follows a deck", () => {
        const search = block({ subject: { ...subject, binding: "following" }, general: true });
        expect(isOffered(search, nobody)).toBe(true);
        expect(isOffered(search, { ...nobody, subject: own })).toBe(false);
    });

    it("leaves a block without a deck out of a deck's group", () => {
        expect(isOffered(block({ paths: ["/home"] }), { ...nobody, subject: own })).toBe(false);
    });

    it("leaves out a block its own permission check refuses", () => {
        const history = block({ subject, offered: ({ role }) => role === "Owner" });
        expect(isOffered(history, { account, subject: own, role: "Owner" })).toBe(true);
        expect(isOffered(history, { account, subject: own, role: "Editor" })).toBe(false);
    });
});

describe("the title of a Tab", () => {
    const tg = (key: string) => key;
    const tab = {};

    it("names the deck", () => {
        expect(titleOf(block({ subject }), tab, "Atraxa", tg)).toBe("Atraxa: Statistics");
    });

    it("is the block's own without a deck", () => {
        expect(titleOf(block({ subject }), tab, null, tg)).toBe("Statistics");
    });

    it("counts from the second one on", () => {
        expect(titleOf(block({ subject }), { number: 1 }, "Atraxa", tg)).toBe("Atraxa: Statistics");
        expect(titleOf(block({ subject }), { number: 2 }, "Atraxa", tg)).toBe("Atraxa: Statistics 2");
    });
});
