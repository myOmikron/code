import { describe, expect, it } from "vitest";
import { formFactorOf } from "src/workspace/form-factor";

const touch = (width: number, height: number, window = width) =>
    formFactorOf({ width: window, shortSide: Math.min(width, height), touch: true });

describe("the kind of window", () => {
    it("is a phone in a narrow window on a computer, whose screen is large", () => {
        expect(formFactorOf({ width: 767, shortSide: 1080, touch: false })).toBe("phone");
        expect(formFactorOf({ width: 768, shortSide: 1080, touch: false })).toBe("desktop");
    });

    it("does not change when a device is turned", () => {
        const devices: Array<[string, [number, number], string]> = [
            ["a phone", [390, 844], "phone"],
            ["a large phone", [440, 956], "phone"],
            ["a small tablet", [744, 1133], "desktop"],
            ["a tablet", [820, 1180], "desktop"],
        ];
        for (const [name, [width, height], kind] of devices) {
            expect(touch(width, height), `${name} held upright`).toBe(kind);
            expect(touch(height, width), `${name} on its side`).toBe(kind);
        }
    });

    it("is a phone in the narrow half of a tablet's split screen", () => {
        expect(touch(1180, 820, 375)).toBe("phone");
        expect(touch(1180, 820, 785)).toBe("desktop");
    });
});
