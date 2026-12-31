import { describe, expect, it } from "vitest";
import { tabShapeOf } from "src/workspace/tab-shape";

const shape = (width: number, height: number) => tabShapeOf({ width, height, phone: false });

describe("the shape of a Tab", () => {
    it("is flat in the strip at the bottom edge", () => {
        expect(shape(1400, 260)).toBe("flat");
    });

    it("is narrow in the column at a side", () => {
        expect(shape(320, 900)).toBe("narrow");
    });

    it("is large in the middle of the window", () => {
        expect(shape(1000, 800)).toBe("large");
    });

    it("stays flat in a strip between two open edges, and is narrow once no whole chart fits beside another", () => {
        expect(shape(480, 260)).toBe("flat");
        expect(shape(479, 260)).toBe("narrow");
    });

    it("changes where a strip is pulled up or a column is widened", () => {
        expect(shape(1000, 419)).toBe("flat");
        expect(shape(1000, 420)).toBe("large");
        expect(shape(639, 900)).toBe("narrow");
        expect(shape(640, 900)).toBe("large");
    });

    it("is narrow on a phone, held upright or sideways", () => {
        const sheets: Array<[number, number]> = [
            [390, 360],
            [390, 700],
            [844, 150],
            [844, 300],
        ];
        for (const [width, height] of sheets) {
            expect(tabShapeOf({ width, height, phone: true }), `${width} by ${height}`).toBe("narrow");
        }
    });
});
