import { expect, it } from "vitest";
import { deckPlace } from "src/workspace/deck-place";

it("opens a deck the reader may edit under its own URL", () => {
    expect(deckPlace("d1", "Owner").subject).toEqual({ kind: "deck", area: "own", id: "d1" });
    expect(deckPlace("d1", "Editor").subject).toEqual({ kind: "deck", area: "own", id: "d1" });
});

it("opens a deck the reader may only look at as a Collaborator's", () => {
    expect(deckPlace("d1", "Viewer").subject).toEqual({ kind: "deck", area: "collaborating", id: "d1" });
});
