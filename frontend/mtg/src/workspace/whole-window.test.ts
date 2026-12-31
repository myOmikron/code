import { describe, expect, it } from "vitest";
import { takesWholeWindow } from "src/workspace/whole-window";

describe("the pages outside the Workspace", () => {
    it.each([
        "/scan/live",
        "/scan/live/7f",
        "/game-utils/life-tracker",
        "/auth/login?next=1",
        "/tournaments/7f/matches/9c/life?game=2",
    ])("%s takes the whole window", (href) => {
        expect(takesWholeWindow(href)).toBe(true);
    });

    it.each(["/scan", "/scan/staged/7f", "/game-utils", "/tournaments", "/tournaments/7f/rounds", "/watch-lists/7f"])(
        "%s leaves room for the way back",
        (href) => {
            expect(takesWholeWindow(href)).toBe(false);
        },
    );
});
